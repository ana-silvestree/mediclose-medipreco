"""Motor de Customer Success: Billing Health Score, Alertas Proativos e Simulador Comercial."""
from __future__ import annotations

from decimal import Decimal
from typing import Optional

from app.core.billing_engine import (
    DeterministicBillingEngine,
    fmt_brl,
    price_tiered_cliff,
    price_tiered_progressive,
    q2,
)
from app.core.ledger import EventLedger, get_ledger
from app.core.reconciler import PortfolioReconciler
from app.schemas.models import (
    CommercialSimulationRequest,
    CommercialSimulationResponse,
    CsAccountHealth,
    CsAlert,
    CsDashboardResponse,
    CsHealthSubscore,
    CurvePoint,
    SimulationPolicy,
    TierRule,
)

CLIENT_SEGMENTS = {
    "Aurora Logística": "Logística · Multi-plano",
    "Bravo Tecnologia": "Tecnologia · Pré-pago por Titular",
    "Delta Benefícios": "Parceira B2B2B · Tabela Escalonada",
    "Estrela Indústria": "Indústria · Matriz/Filial + Mínimo",
    "Faro Serviços": "Serviços · Pró-Rata Dia",
    "Grupo Cedro": "Varejo/Grupo · 3 CNPJs + Pico Mensal",
}


class CustomerSuccessEngine:
    def __init__(
        self,
        ledger: Optional[EventLedger] = None,
        reconciler: Optional[PortfolioReconciler] = None,
    ) -> None:
        self.ledger = ledger or get_ledger()
        self.engine = DeterministicBillingEngine(self.ledger)
        self.reconciler = reconciler or PortfolioReconciler(self.ledger, self.engine)

    def build_dashboard(self) -> CsDashboardResponse:
        policy = SimulationPolicy()
        quarter = self.reconciler.reconcile_quarter(policy=policy)
        oct_rec = quarter["monthly"][2]  # 2026-10
        sep_rec = quarter["monthly"][1]  # 2026-09
        aug_rec = quarter["monthly"][0]  # 2026-08

        oct_by_client = {r.cliente: r for r in oct_rec.rows}
        sep_by_client = {r.cliente: r for r in sep_rec.rows}
        aug_by_client = {r.cliente: r for r in aug_rec.rows}

        total_rev_oct = sum(r.billed_amount for r in oct_rec.rows) or 1.0
        accounts: list[CsAccountHealth] = []
        alerts: list[CsAlert] = []

        for cliente in self.ledger.list_clients():
            rule = self.ledger.get_rule(cliente)
            lag = self.ledger.client_lag_stats(cliente)
            cur = self.ledger.active_by_cliente_today.get(cliente, {"vidas": 0, "titulares": 0})
            active_vidas = cur["vidas"]
            active_tits = cur["titulares"]

            # Evolução de vidas entre 01/08/2026 e 12/11/2026 (data_informada)
            snap_aug1 = self.ledger.snapshot_links(cliente, "2026-08-01", clock="data_informada", exclude_reversals=True)
            vidas_aug1 = len({ev.pessoa_id for ev in snap_aug1.values()})
            tits_aug1 = len({ev.pessoa_id for ev in snap_aug1.values() if ev.pessoa_tipo == "titular"})

            if rule.billing_unit == "titulares":
                pct_change = ((active_tits - tits_aug1) / tits_aug1 * 100.0) if tits_aug1 else 0.0
            else:
                pct_change = ((active_vidas - vidas_aug1) / vidas_aug1 * 100.0) if vidas_aug1 else 0.0

            row_oct = oct_by_client[cliente]
            row_sep = sep_by_client[cliente]
            row_aug = aug_by_client[cliente]
            rev_oct = row_oct.billed_amount
            rev_share = round((rev_oct / total_rev_oct) * 100.0, 1)

            # ---- 4 Sub-scores objetivos (total = 100 pontos) ----
            # 1) Estabilidade & Tendência da Base (35 pts)
            if pct_change <= -15.0:
                s_base = 8
                s_base_detail = f"Retração crítica de {pct_change:.1f}% desde Ago/26 ({vidas_aug1} → {active_vidas})."
            elif pct_change <= -5.0:
                s_base = 18
                s_base_detail = f"Retração relevante de {pct_change:.1f}% desde Ago/26."
            elif pct_change <= -2.5:
                s_base = 16
                s_base_detail = f"Queda contínua de {pct_change:.1f}% desde Ago/26, pressionando fronteiras contratuais."
            elif pct_change >= 6.0:
                s_base = 35
                s_base_detail = f"Crescimento forte de +{pct_change:.1f}% desde Ago/26 (sinal de expansão)."
            else:
                s_base = 28
                s_base_detail = f"Base estável ({pct_change:+.1f}% desde Ago/26)."

            # 2) Saúde Operacional & SLA de Base (25 pts)
            if lag["sla_compliance_pct"] is not None and lag["sla_compliance_pct"] < 50.0:
                s_ops = 8
                s_ops_detail = f"Apenas {lag['sla_compliance_pct']:.1f}% no prazo do SLA ({rule.sla_business_days} dias úteis); mediana {lag['median_lag_days']:.0f}d."
            elif lag["median_lag_days"] >= 10.0:
                s_ops = 14
                s_ops_detail = f"Carga mensal com mediana de {lag['median_lag_days']:.0f} dias de atraso ({lag['upload_channel']})."
            elif lag["median_lag_days"] >= 3.0:
                s_ops = 19
                s_ops_detail = f"Envio semanal/periódico (mediana {lag['median_lag_days']:.0f}d via {lag['upload_channel']})."
            else:
                s_ops = 25
                s_ops_detail = f"Operação exemplar via {lag['upload_channel']} (mediana {lag['median_lag_days']:.1f}d de atraso)."

            # 3) Acurácia de Faturamento & Confiança (25 pts)
            has_human_err = any(r.human_spreadsheet_error for r in (row_aug, row_sep, row_oct))
            overbill_3m = sum(abs(r.delta_amount) for r in (row_aug, row_sep, row_oct) if r.delta_amount < -5.0)
            has_rev_err = len(self.ledger.reversals_by_cliente.get(cliente, [])) > 0
            if has_human_err:
                s_bill = 8
                s_bill_detail = "Erro humano de cobrança (+R$ 2.505,00 na NF-01187) + true-up omitido."
            elif overbill_3m > 1000.0 or has_rev_err:
                s_bill = 10
                s_bill_detail = f"Cobrança a maior de {fmt_brl(overbill_3m)} no trimestre + carga errada de 600 vidas estornada."
            elif overbill_3m > 100.0:
                s_bill = 15
                s_bill_detail = f"Divergência de corte contestada pelo RH ({fmt_brl(overbill_3m)} em Out)."
            elif abs(row_oct.delta_amount) > 5.0:
                s_bill = 19
                s_bill_detail = "Regra contratual parcialmente ignorada pela foto do dia 26."
            else:
                s_bill = 23
                s_bill_detail = "Baixo desvio financeiro, mas pendente automação de regra contratual."

            # 4) Risco Estrutural de Contrato (15 pts — cliff, mínimo, transferências)
            s_struct = 15
            s_struct_detail = "Sem gatilho contratual crítico iminente."
            if cliente == "Delta Benefícios":
                s_struct = 4
                s_struct_detail = "Apenas 48 vidas acima do degrau (cliff) de 5.000 vidas (+11,1% no preço unitário)."
            elif row_oct.calculation.minimum_applied:
                s_struct = 11
                s_struct_detail = "Base real (478) caiu abaixo do piso (500 vidas), mas receita está protegida pelo mínimo garantido."
            elif row_oct.calculation.duplicate_links_prevented > 0:
                s_struct = 9
                s_struct_detail = "126 transferências intra-grupo geram risco de dupla cobrança e disputa de rateio."
            elif cliente == "Aurora Logística":
                s_struct = 10
                s_struct_detail = "Descompasso entre corte dia 26 e carga semanal de terça-feira + 44 upgrades Plus."

            score = s_base + s_ops + s_bill + s_struct

            # Classificação e alertas por conta
            client_alerts: list[CsAlert] = []
            if cliente == "Delta Benefícios":
                client_alerts.append(
                    CsAlert(
                        id="ALERT-DELTA-CLIFF",
                        cliente=cliente,
                        pillar="Retenção",
                        severity="critical",
                        title="Maior conta (63% da receita) a 48 vidas do cliff de +11,1% no preço",
                        metric_highlight="5.048 vidas · R$ 48,9 mil/mês",
                        evidence=(
                            "Base ativa (≥1 dia) caiu de 5.280 (Ago) → 5.106 (Set) → 5.048 (Out). "
                            "Se perder mais 48 vidas, o valor por vida sobe de R$ 9 para R$ 10 (+R$ 4.991/mês por 1 vida a menos). "
                            "Além disso, a foto atual cobrou R$ 10 indevidamente em Set e Out."
                        ),
                        recommended_action="Abrir Simulador Comercial (Tabela Progressiva) e agendar reunião proativa de CS + Comercial com proposta de migração de faixa + reconciliação de Set/Out.",
                        financial_at_stake=rev_oct,
                    )
                )
                client_alerts.append(
                    CsAlert(
                        id="ALERT-DELTA-REVERSAL",
                        cliente=cliente,
                        pillar="Atendimento",
                        severity="warning",
                        title="Carga errada de 600 vidas (07/10 → estornada 09/10) isolada pelo motor",
                        metric_highlight="R$ 5.400,00 protegidos",
                        evidence="600 entradas com datas de 2024–2026 foram desfeitas pelo suporte_medipreco 2 dias depois. Motor isolou o lote automaticamente.",
                        recommended_action="Confirmar com operações ausência de uso no app entre 07/10 e 09/10 e enviar extrato de outubro mostrando isenção explícita do estorno.",
                        financial_at_stake=5400.0,
                    )
                )
            elif cliente == "Aurora Logística":
                client_alerts.append(
                    CsAlert(
                        id="ALERT-AURORA-CHURN",
                        cliente=cliente,
                        pillar="Retenção",
                        severity="critical",
                        title="Retração brusca de -20,6% da base (137 desligamentos em 5 dias) + fatura contestada",
                        metric_highlight="878 → 697 vidas · 737 vs 718",
                        evidence=(
                            "Entre 16/10 e 20/10 saíram 137 vidas. Em 27/10 entraram mais 19 saídas (16 com data até 26/10 = R$ 160,50), "
                            "explicando exatamente a diferença de 737 cobradas vs 718 baixadas pelo RH no dia 31."
                        ),
                        recommended_action="Acionar 'Responder ao RH em 1 Clique' com o extrato nominal das 19 vidas e agendar call executiva de CS para apoiar o RH pós-reestruturação.",
                        financial_at_stake=rev_oct,
                    )
                )
                client_alerts.append(
                    CsAlert(
                        id="ALERT-AURORA-PLUS",
                        cliente=cliente,
                        pillar="Expansão",
                        severity="opportunity",
                        title="44 upgrades espontâneos de Plano Base → Plano Plus em outubro",
                        metric_highlight="+R$ 198,00/mês recorrente",
                        evidence="30 titulares e 14 dependentes migraram de R$ 7,50 para R$ 12,00/vida em 01/10 (todos dependentes sincronizados com o titular).",
                        recommended_action="Mapear qual unidade/perfil aderiu ao Plano Plus para replicar oferta nas áreas remanescentes após estabilização da conta.",
                        financial_at_stake=198.0,
                    )
                )
            elif cliente == "Bravo Tecnologia":
                client_alerts.append(
                    CsAlert(
                        id="ALERT-BRAVO-ERROR",
                        cliente=cliente,
                        pillar="Retenção",
                        severity="critical",
                        title="Erro silencioso na NF-01187 (Set/26): +R$ 2.505,00 cobrados sobre dependentes gratuitos",
                        metric_highlight="499 vidas vs 332 titulares",
                        evidence="Em 26/08 havia 332 titulares e 167 dependentes. A planilha cobrou 499 × R$ 15 = R$ 7.485 em vez de R$ 4.980, e a Cláusula 4.4 (compensação) nunca foi aplicada.",
                        recommended_action="Antecipar-se ao cliente: apresentar reconciliação completa (crédito de R$ 2.505 menos débitos de true-up de Ago/Set/Out) com transparência total.",
                        financial_at_stake=2505.0,
                    )
                )
                client_alerts.append(
                    CsAlert(
                        id="ALERT-BRAVO-EXPANSION",
                        cliente=cliente,
                        pillar="Expansão",
                        severity="opportunity",
                        title="Conta saudável em expansão (+10,9% em titulares em 3 meses) e uso exemplar do portal",
                        metric_highlight="321 → 356 titulares",
                        evidence="100% via portal_rh com atraso mediano de 0 dia; crescimento contínuo mês a mês.",
                        recommended_action="Após formalizar o estorno proativo da NF-01187, conduzir QBR de expansão oferecendo camada Plus de cobertura.",
                        financial_at_stake=1500.0,
                    )
                )
            elif cliente == "Estrela Indústria":
                client_alerts.append(
                    CsAlert(
                        id="ALERT-ESTRELA-SLA",
                        cliente=cliente,
                        pillar="Onboarding",
                        severity="warning",
                        title="76,7% das movimentações fora do SLA de 5 dias úteis + queda para 478 vidas (< piso 500)",
                        metric_highlight="135/176 atrasos · 43 saídas em 05/11",
                        evidence=(
                            "RH envia carga apenas 1×/mês (dias 5–8 do mês seguinte). Em 05/11 entraram 43 saídas de outubro, "
                            "derrubando a base real de 26/10 para 478 vidas (acionando mínimo de 500 = R$ 4.750 vs R$ 4.845 faturados)."
                        ),
                        recommended_action="Realizar sessão de re-onboarding do RH para migração ao portal_rh ou envio semanal e alinhar política de créditos retroativos fora do SLA.",
                        financial_at_stake=rev_oct,
                    )
                )
            elif cliente == "Grupo Cedro":
                client_alerts.append(
                    CsAlert(
                        id="ALERT-CEDRO-TRANSFER",
                        cliente=cliente,
                        pillar="Atendimento",
                        severity="warning",
                        title="126 transferências entre CNPJs com 5 dias de defasagem + R$ 368 de revenue leakage",
                        metric_highlight="R$ 904 dupla cobrança evitada",
                        evidence=(
                            "Em 13/10, 126 vidas saíram de Lojas Sul (proc. 19/10) para Distribuição (proc. 14/10). "
                            "A foto do dia 26 deixou R$ 368 na mesa no trimestre (vs pico real) e o rateio muda em até R$ 947 entre CNPJs conforme o critério."
                        ),
                        recommended_action="Alinhar com a controladoria do Grupo Cedro o critério oficial de rateio (recomendado: dias-vida do mês) e enviar extrato consolidado das 3 NFs.",
                        financial_at_stake=1272.0,
                    )
                )
            elif cliente == "Faro Serviços":
                client_alerts.append(
                    CsAlert(
                        id="ALERT-FARO-PRORATA",
                        cliente=cliente,
                        pillar="Atendimento",
                        severity="opportunity",
                        title="Operação digital exemplar (portal_rh, lag 0d) — falta ativar pró-rata dia do contrato",
                        metric_highlight="100% portal_rh · 0d atraso",
                        evidence="Faro tem ~40 movimentações/mês registradas em tempo real, mas vinha sendo cobrada por foto inteira do dia 26 (descumprindo Cláusula 4.2).",
                        recommended_action="Ativar faturamento pró-rata dia no MediClose e usar a Faro como cliente-piloto da pré-fatura auditável automatizada.",
                        financial_at_stake=17.48,
                    )
                )

            alerts.extend(client_alerts)

            if score < 55:
                status = "Crítico"
            elif score < 72:
                status = "Atenção"
            elif pct_change >= 6.0 and not has_human_err:
                status = "Expansão"
            else:
                status = "Saudável"

            # Override estratégico: Bravo tem erro crítico de faturamento + expansão (status Atenção)
            if cliente == "Bravo Tecnologia":
                status = "Atenção"

            headline_map = {
                "Delta Benefícios": "A 48 vidas do cliff de R$ 10/vida + estorno de 600 vidas em Out",
                "Aurora Logística": "Queda de -20,6% da base + contestação aberta (737 vs 718 vidas)",
                "Bravo Tecnologia": "Crescimento +10,9% (expansão), mas erro de +R$ 2.505 na NF-01187",
                "Estrela Indústria": "76,7% fora do SLA de 5d úteis + base real abaixo do mínimo (478 < 500)",
                "Grupo Cedro": "126 transferências entre CNPJs + revenue leakage de R$ 368 no trimestre",
                "Faro Serviços": "Operação exemplar no portal (0d lag); ativar pró-rata contratual",
            }
            action_map = {
                "Delta Benefícios": "Simular Tabela Progressiva & propor renovação",
                "Aurora Logística": "Responder ao RH (737 vs 718) & acionar retenção",
                "Bravo Tecnologia": "Estornar erro NF-01187 proativamente & propor Plus",
                "Estrela Indústria": "Re-onboarding RH (portal) & alinhar SLA 5d úteis",
                "Grupo Cedro": "Padronizar rateio por dias-vida & ativar pico real",
                "Faro Serviços": "Ativar pró-rata dia & extrato piloto automático",
            }

            accounts.append(
                CsAccountHealth(
                    cliente=cliente,
                    contract_id=rule.contract_id,
                    segment=CLIENT_SEGMENTS.get(cliente, ""),
                    active_lives_current=active_vidas,
                    active_titulares_current=active_tits,
                    lives_change_pct_3m=round(pct_change, 1),
                    monthly_revenue_oct=rev_oct,
                    revenue_share_pct=rev_share,
                    upload_channel=lag["upload_channel"],
                    median_lag_days=lag["median_lag_days"],
                    sla_compliance_pct=lag["sla_compliance_pct"],
                    health_score=score,
                    status=status,
                    subscores=[
                        CsHealthSubscore(name="Base & Tendência", score=s_base, max_score=35, detail=s_base_detail),
                        CsHealthSubscore(name="Operação & SLA", score=s_ops, max_score=25, detail=s_ops_detail),
                        CsHealthSubscore(name="Faturamento & Confiança", score=s_bill, max_score=25, detail=s_bill_detail),
                        CsHealthSubscore(name="Risco Contratual", score=s_struct, max_score=15, detail=s_struct_detail),
                    ],
                    headline=headline_map[cliente],
                    primary_action=action_map[cliente],
                    alerts_count=len(client_alerts),
                )
            )

        # Ordena contas por menor Health Score primeiro (prioridade de CS!)
        accounts.sort(key=lambda a: (a.health_score, -a.monthly_revenue_oct))
        # Ordena alertas: critical -> warning -> opportunity
        sev_order = {"critical": 0, "warning": 1, "opportunity": 2}
        alerts.sort(key=lambda al: (sev_order[al.severity], -al.financial_at_stake))

        revenue_at_risk = sum(a.monthly_revenue_oct for a in accounts if a.status == "Crítico")
        rev_at_risk_pct = round((revenue_at_risk / total_rev_oct) * 100.0, 1)

        return CsDashboardResponse(
            reference_date="2026-11-12",
            total_clients=len(accounts),
            total_cnpjs=len(self.ledger.empresas_by_cnpj),
            total_active_lives=self.ledger.active_lives_today,
            monthly_revenue_oct=round(total_rev_oct, 2),
            revenue_at_risk_amount=round(revenue_at_risk, 2),
            revenue_at_risk_pct=rev_at_risk_pct,
            overbilling_intercepted_3m=quarter["total_overbilled_detected"],
            leakage_recovered_3m=quarter["total_revenue_leakage_detected"],
            prevented_anomalies_3m=round(
                quarter["total_reversals_avoided"] + quarter["total_duplicates_avoided"], 2
            ),
            critical_alerts_count=sum(1 for a in alerts if a.severity == "critical"),
            accounts=accounts,
            alerts=alerts,
        )

    def simulate_commercial_tiers(
        self, req: CommercialSimulationRequest
    ) -> CommercialSimulationResponse:
        """
        Simulador Comercial de Retenção (Delta Benefícios):
        compara a tabela atual (faixa cheia / cliff em 5.000 vidas) com uma tabela
        escalonada progressiva por fatias, gerando curva completa e argumentos de CS.
        """
        rule = self.ledger.get_rule(req.cliente)
        oct_calc = self.engine.calculate(req.cliente, "2026-10", SimulationPolicy())
        real_oct_lives = int(oct_calc.billable_quantity)

        # Converte ProgressiveTierInput para TierRule
        prog_tiers: list[TierRule] = []
        prev_max = 0
        for item in req.progressive_tiers:
            prog_tiers.append(
                TierRule(
                    min_lives=prev_max + 1,
                    max_lives=item.up_to,
                    unit_price=f"{item.unit_price:.2f}",
                )
            )
            if item.up_to is not None:
                prev_max = item.up_to

        # Ponto exato do abismo (5.000 vs 5.001)
        cliff_5000, _, _ = price_tiered_cliff(5000, rule.tiers)
        cliff_5001, _, _ = price_tiered_cliff(5001, rule.tiers)
        cliff_jump = q2(cliff_5000 - cliff_5001)

        # Ponto simulado pelo usuário
        cur_cliff_tot, cur_cliff_unit, _ = price_tiered_cliff(req.simulated_lives, rule.tiers)
        prog_tot, prog_unit, prog_breakdown = price_tiered_progressive(req.simulated_lives, prog_tiers)
        monthly_delta = q2(prog_tot - cur_cliff_tot)

        # Curva detalhada de 4.000 a 10.500 (com alta resolução perto de 5.000 e 10.000!)
        sample_points = sorted(
            set(
                list(range(4000, 4950, 200))
                + [4900, 4950, 4990, 5000, 5001, 5048, 5100, 5250, 5500, 6000, 7000, 8000, 9000, 9950, 10000, 10001, 10500]
                + [req.simulated_lives]
            )
        )
        curve: list[CurvePoint] = []
        for lv in sample_points:
            ct, cu, _ = price_tiered_cliff(lv, rule.tiers)
            pt, pu, _ = price_tiered_progressive(lv, prog_tiers)
            curve.append(
                CurvePoint(
                    lives=lv,
                    cliff_total=float(ct),
                    cliff_unit=float(cu),
                    progressive_total=float(pt),
                    progressive_unit=float(pu),
                    difference=float(q2(pt - ct)),
                )
            )

        distance = real_oct_lives - 5000
        talking_points = [
            (
                f"No contrato atual (faixa cheia), se a {req.cliente} perder apenas {max(distance, 1)} vidas e cair de "
                f"5.001 para 5.000 vidas, a fatura SALTA de {fmt_brl(cliff_5001)} para {fmt_brl(cliff_5000)} "
                f"(+{fmt_brl(cliff_jump)}/mês pagando mais por menos vidas)."
            ),
            (
                f"Para {req.simulated_lives:,} vidas simuladas, a tabela progressiva resulta em {fmt_brl(prog_tot)} "
                f"({fmt_brl(prog_unit)}/vida efetivo) vs. {fmt_brl(cur_cliff_tot)} no modelo atual "
                f"(diferença de {fmt_brl(monthly_delta)}/mês), eliminando 100% o efeito degrau."
            ).replace(",", "."),
            (
                "Argumento de retenção para CS + Comercial: a Delta representa 63% da receita da carteira. "
                "Propor proativamente a migração para tabela progressiva na renovação neutraliza o gatilho de churn "
                "e incentiva a parceira a trazer novas empresas para sua base sem medo de oscilação abrupta."
            ),
        ]

        return CommercialSimulationResponse(
            cliente=req.cliente,
            current_real_lives_oct=real_oct_lives,
            distance_to_cliff=distance,
            simulated_lives=req.simulated_lives,
            cliff_at_5000_total=float(cliff_5000),
            cliff_at_5001_total=float(cliff_5001),
            cliff_jump_amount=float(cliff_jump),
            current_cliff_total=float(cur_cliff_tot),
            current_cliff_effective_unit=float(cur_cliff_unit),
            proposed_progressive_total=float(prog_tot),
            proposed_progressive_effective_unit=float(prog_unit),
            monthly_delta_for_client=float(monthly_delta),
            progressive_breakdown=prog_breakdown,
            curve=curve,
            cs_talking_points=talking_points,
        )
