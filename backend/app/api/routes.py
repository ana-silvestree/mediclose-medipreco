"""Rotas REST do MediClose — CS Dashboard, Fechamento, Dossiê, Simulador Comercial e Contratos."""
from __future__ import annotations

import csv
import io
from typing import Literal, Optional

from fastapi import APIRouter, File, HTTPException, Query, UploadFile
from fastapi.responses import StreamingResponse

from app.ai.contract_extractor import extract_contract_from_pdf, list_kit_contract_pdfs
from app.ai.rh_responder import generate_rh_response
from app.config import CONTRACTS_DIR, active_llm_provider
from app.core.billing_engine import DeterministicBillingEngine
from app.core.cs_health import CustomerSuccessEngine
from app.core.ledger import get_ledger
from app.core.reconciler import PortfolioReconciler
from app.schemas.models import (
    BillingCalculationResult,
    CommercialSimulationRequest,
    CommercialSimulationResponse,
    ContractExtractionResponse,
    ContractRuleSpec,
    CsDashboardResponse,
    DateDiffResult,
    PortfolioReconciliationResponse,
    RhResponderRequest,
    RhResponderResponse,
    SimulationPolicy,
)

router = APIRouter(prefix="/api")


@router.get("/health")
def health_check() -> dict:
    ledger = get_ledger()
    return {
        "status": "ok",
        "service": "MediClose API",
        "llm_provider": active_llm_provider(),
        "clients_loaded": len(ledger.rules_by_cliente),
        "events_loaded": sum(len(v) for v in ledger.events_by_cliente.values()),
        "invoices_loaded": len(ledger.notas),
    }


@router.get("/cs/dashboard", response_model=CsDashboardResponse)
def get_cs_dashboard() -> CsDashboardResponse:
    return CustomerSuccessEngine().build_dashboard()


@router.get("/contracts", response_model=list[ContractRuleSpec])
def list_contracts() -> list[ContractRuleSpec]:
    ledger = get_ledger()
    return [ledger.get_rule(c) for c in ledger.list_clients()]


@router.get("/contracts/pdfs")
def list_contract_pdfs() -> list[dict]:
    return list_kit_contract_pdfs()


@router.post("/contracts/extract-kit/{filename}", response_model=ContractExtractionResponse)
def extract_kit_contract(filename: str, use_llm: bool = Query(default=True)) -> ContractExtractionResponse:
    safe_name = filename.replace("/", "").replace("\\", "")
    pdf_path = CONTRACTS_DIR / safe_name
    if not pdf_path.exists() or pdf_path.suffix.lower() != ".pdf":
        raise HTTPException(status_code=404, detail=f"Contrato PDF não encontrado: {safe_name}")
    return extract_contract_from_pdf(safe_name, pdf_path.read_bytes(), use_llm=use_llm)


@router.post("/contracts/extract-upload", response_model=ContractExtractionResponse)
def extract_uploaded_contract(
    file: UploadFile = File(...),
    use_llm: bool = Query(default=True),
) -> ContractExtractionResponse:
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Envie um arquivo em formato PDF.")
    content = file.file.read()
    return extract_contract_from_pdf(file.filename, content, use_llm=use_llm)


@router.post("/reconciliation/{competencia}", response_model=PortfolioReconciliationResponse)
def reconcile_competencia(
    competencia: str,
    policy: Optional[SimulationPolicy] = None,
) -> PortfolioReconciliationResponse:
    reconciler = PortfolioReconciler()
    return reconciler.reconcile_month(competencia, policy=policy or SimulationPolicy())


@router.post("/reconciliation-quarter")
def reconcile_quarter(policy: Optional[SimulationPolicy] = None) -> dict:
    reconciler = PortfolioReconciler()
    return reconciler.reconcile_quarter(policy=policy or SimulationPolicy())


@router.post("/clients/{cliente}/calculate/{competencia}", response_model=BillingCalculationResult)
def calculate_client_month(
    cliente: str,
    competencia: str,
    policy: Optional[SimulationPolicy] = None,
) -> BillingCalculationResult:
    ledger = get_ledger()
    if cliente not in ledger.rules_by_cliente:
        raise HTTPException(status_code=404, detail=f"Cliente não encontrado: {cliente}")
    engine = DeterministicBillingEngine(ledger)
    return engine.calculate(cliente, competencia, policy=policy or SimulationPolicy())


@router.get("/clients/{cliente}/diff", response_model=DateDiffResult)
def get_client_date_diff(
    cliente: str,
    date_a: str = Query(default="2026-10-26 09:00:00"),
    clock_a: Literal["data_processamento", "data_informada"] = Query(default="data_processamento"),
    date_b: str = Query(default="2026-10-31 23:59:59"),
    clock_b: Literal["data_processamento", "data_informada"] = Query(default="data_processamento"),
    exclude_reversals: bool = Query(default=True),
) -> DateDiffResult:
    ledger = get_ledger()
    if cliente not in ledger.rules_by_cliente:
        raise HTTPException(status_code=404, detail=f"Cliente não encontrado: {cliente}")
    return ledger.diff_between_dates(
        cliente=cliente,
        date_a=date_a,
        clock_a=clock_a,
        date_b=date_b,
        clock_b=clock_b,
        exclude_reversals=exclude_reversals,
    )


@router.get("/clients/{cliente}/diff/export-csv")
def export_client_diff_csv(
    cliente: str,
    date_a: str = Query(default="2026-10-26 09:00:00"),
    clock_a: Literal["data_processamento", "data_informada"] = Query(default="data_processamento"),
    date_b: str = Query(default="2026-10-31 23:59:59"),
    clock_b: Literal["data_processamento", "data_informada"] = Query(default="data_processamento"),
) -> StreamingResponse:
    ledger = get_ledger()
    if cliente not in ledger.rules_by_cliente:
        raise HTTPException(status_code=404, detail=f"Cliente não encontrado: {cliente}")
    diff = ledger.diff_between_dates(cliente, date_a, clock_a, date_b, clock_b, exclude_reversals=True)

    buf = io.StringIO()
    writer = csv.writer(buf, delimiter=";")
    writer.writerow(
        [
            "pessoa_id",
            "tipo",
            "plano",
            "cnpj",
            "razao_social",
            "movimento",
            "data_informada",
            "data_processamento",
            "origem",
            "antes_do_corte",
            "valor_unitario_brl",
            "impacto_brl",
        ]
    )
    for p in diff.people:
        writer.writerow(
            [
                p.pessoa_id,
                p.tipo,
                p.plano,
                p.cnpj,
                p.razao_social,
                p.direction,
                p.data_informada,
                p.data_processamento,
                p.origem,
                "SIM" if p.occurred_before_cutoff else "NAO",
                f"{p.unit_price:.2f}",
                f"{p.monetary_impact:.2f}",
            ]
        )

    buf.seek(0)
    safe_cli = cliente.lower().replace(" ", "_")
    headers = {"Content-Disposition": f'attachment; filename="extrato_auditavel_{safe_cli}.csv"'}
    return StreamingResponse(iter([buf.getvalue()]), media_type="text/csv; charset=utf-8", headers=headers)


@router.post("/cs/rh-responder", response_model=RhResponderResponse)
def respond_to_rh(req: RhResponderRequest) -> RhResponderResponse:
    ledger = get_ledger()
    if req.cliente not in ledger.rules_by_cliente:
        raise HTTPException(status_code=404, detail=f"Cliente não encontrado: {req.cliente}")
    return generate_rh_response(req, ledger=ledger)


@router.post("/commercial/simulate-tiers", response_model=CommercialSimulationResponse)
def simulate_commercial_tiers(req: CommercialSimulationRequest) -> CommercialSimulationResponse:
    ledger = get_ledger()
    if req.cliente not in ledger.rules_by_cliente:
        raise HTTPException(status_code=404, detail=f"Cliente não encontrado: {req.cliente}")
    return CustomerSuccessEngine(ledger).simulate_commercial_tiers(req)
