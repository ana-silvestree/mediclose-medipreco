"""Testes de validação funcional, tratamento de erros, segurança básica, qualidade da IA e latência."""
from __future__ import annotations

import io
import time
import pytest
from fastapi import HTTPException, UploadFile

from app.api import routes
from app.ai.contract_extractor import extract_contract_from_pdf
from app.schemas.models import CommercialSimulationRequest, RhResponderRequest, SimulationPolicy


def test_error_handling_invalid_inputs():
    # Competência inválida
    with pytest.raises(HTTPException) as exc1:
        routes.reconcile_competencia("2026-13", SimulationPolicy())
    assert exc1.value.status_code == 400

    # Cliente inexistente -> 404
    with pytest.raises(HTTPException) as exc2:
        routes.calculate_client_month("Empresa Fantasma", "2026-10", SimulationPolicy())
    assert exc2.value.status_code == 404

    # Data malformada -> 400
    with pytest.raises(HTTPException) as exc3:
        routes.get_client_date_diff("Aurora Logística", date_a="31/10/2026", date_b="2026-10-31")
    assert exc3.value.status_code == 400

    # Volume simulado fora do intervalo -> 400
    with pytest.raises(HTTPException) as exc4:
        routes.simulate_commercial_tiers(CommercialSimulationRequest(simulated_lives=0))
    assert exc4.value.status_code == 400


def test_security_path_traversal_and_pdf_upload_validation():
    # Path traversal bloqueado
    with pytest.raises(HTTPException) as exc_pt:
        routes.extract_kit_contract("../base.sqlite", use_llm=False)
    assert exc_pt.value.status_code == 400

    # Upload que não é PDF (.txt)
    fake_txt = UploadFile(filename="contrato.txt", file=io.BytesIO(b"texto qualquer"))
    with pytest.raises(HTTPException) as exc_ext:
        routes.extract_uploaded_contract(file=fake_txt, use_llm=False)
    assert exc_ext.value.status_code == 400

    # Upload .pdf com assinatura falsa (sem %PDF-)
    fake_pdf = UploadFile(filename="falso.pdf", file=io.BytesIO(b"NAO EH PDF"))
    with pytest.raises(HTTPException) as exc_sig:
        routes.extract_uploaded_contract(file=fake_pdf, use_llm=False)
    assert exc_sig.value.status_code == 400

    # Upload acima de 5 MB -> 413
    big_pdf = UploadFile(filename="gigante.pdf", file=io.BytesIO(b"%PDF-1.4" + b"0" * (5 * 1024 * 1024 + 100)))
    with pytest.raises(HTTPException) as exc_big:
        routes.extract_uploaded_contract(file=big_pdf, use_llm=False)
    assert exc_big.value.status_code == 413


def test_security_csv_formula_injection_neutralization():
    assert routes._csv_safe("=SUM(A1:A10)") == "'=SUM(A1:A10)"
    assert routes._csv_safe("+1+1") == "'+1+1"
    assert routes._csv_safe("-CMD|' /C calc'!A0") == "'-CMD|' /C calc'!A0"
    assert routes._csv_safe("@HYPERLINK") == "'@HYPERLINK"
    assert routes._csv_safe("P102873") == "P102873"


def test_ai_rh_responder_zero_hallucination_and_channels():
    """Valida ancoragem numérica exata (zero alucinação) nos canais email e whatsapp."""
    for channel in ("email", "whatsapp"):
        res = routes.respond_to_rh(
            RhResponderRequest(
                cliente="Aurora Logística",
                date_a="2026-10-26 09:00:00",
                clock_a="data_processamento",
                date_b="2026-10-31 23:59:59",
                clock_b="data_processamento",
                channel=channel,
                use_llm=False,
            )
        )
        msg = res.draft_message
        assert "737" in msg
        assert "718" in msg
        assert "19" in msg
        assert "16" in msg
        assert "160,50" in msg
        assert "22,50" in msg
        # Nenhum PII (CPF/email pessoal) exposto
        assert "CPF" not in msg


def test_ai_rh_responder_handles_insufficient_info_zero_diff():
    """Quando duas datas têm contagem idêntica, a resposta é coerente e pede esclarecimento ao RH."""
    res = routes.respond_to_rh(
        RhResponderRequest(
            cliente="Aurora Logística",
            question="Por que minha fatura veio diferente?",
            date_a="2026-10-26 09:00:00",
            clock_a="data_processamento",
            date_b="2026-10-26 09:00:00",
            clock_b="data_processamento",
            channel="email",
            use_llm=False,
        )
    )
    assert res.diff.net_diff == 0
    assert "sem entradas ou saídas" in res.draft_message.lower()
    assert "Informação insuficiente" in res.internal_cs_guidance


def test_all_6_contracts_pdf_extraction_full_precision():
    """Valida precisão 100% (6/6) na extração estruturada dos PDFs reais do kit."""
    expected = {
        "aurora-logistica.pdf": ("vidas", "snapshot_day", "by_plan", "postpaid", "single_invoice", None, None),
        "bravo-tecnologia.pdf": ("titulares", "snapshot_day", "flat", "prepaid_with_trueup", "single_invoice", None, None),
        "delta-beneficios.pdf": ("vidas", "active_any_day", "tiered_cliff", "postpaid", "single_invoice", None, None),
        "estrela-industria.pdf": ("vidas", "snapshot_day", "flat", "postpaid", "consolidated_matriz", 500, 5),
        "faro-servicos.pdf": ("vidas", "pro_rata_day", "flat", "postpaid", "single_invoice", None, None),
        "grupo-cedro.pdf": ("vidas", "monthly_peak", "flat", "postpaid", "proportional_per_cnpj", None, None),
    }
    for fname, exp in expected.items():
        res = routes.extract_kit_contract(fname, use_llm=False)
        r = res.extracted_rule
        got = (
            r.billing_unit,
            r.counting_method,
            r.pricing_model,
            r.payment_timing,
            r.invoice_splitting,
            r.minimum_lives,
            r.sla_business_days,
        )
        assert got == exp, f"Mismatch em {fname}: esperado {exp}, obtido {got}"


def test_performance_cached_endpoints_under_100ms():
    """Valida que após aquecimento do cache bitemporal, dashboard e conciliação respondem em < 100ms."""
    # Warm-up
    routes.get_cs_dashboard()
    routes.reconcile_competencia("2026-10", SimulationPolicy())

    t0 = time.perf_counter()
    routes.get_cs_dashboard()
    dash_ms = (time.perf_counter() - t0) * 1000

    t1 = time.perf_counter()
    routes.reconcile_competencia("2026-10", SimulationPolicy())
    rec_ms = (time.perf_counter() - t1) * 1000

    assert dash_ms < 100.0, f"Dashboard demorou {dash_ms:.1f}ms"
    assert rec_ms < 100.0, f"Reconciliação demorou {rec_ms:.1f}ms"
