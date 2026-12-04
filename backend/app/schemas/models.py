"""Modelos Pydantic v2 do MediClose — contratos, motor determinístico, auditoria e CS."""
from __future__ import annotations

from typing import Literal, Optional
from pydantic import BaseModel, Field


class TierRule(BaseModel):
    min_lives: int
    max_lives: Optional[int] = None
    unit_price: str  # Decimal string, ex: "10.00"


class ContractAmbiguity(BaseModel):
    code: str
    title: str
    description: str
    recommended_policy: str


class ContractRuleSpec(BaseModel):
    contract_id: str
    version: int = 1
    cliente: str
    signed_date: str
    pdf_filename: str
    clause_ref: str
    clause_summary: str

    # 6 dimensões ortogonais do "Lego Contratual"
    billing_unit: Literal["vidas", "titulares"]
    counting_method: Literal["snapshot_day", "active_any_day", "monthly_peak", "pro_rata_day"]
    pricing_model: Literal["flat", "by_plan", "tiered_cliff", "tiered_progressive"]
    unit_price: Optional[str] = None
    plan_prices: dict[str, str] = Field(default_factory=dict)
    tiers: list[TierRule] = Field(default_factory=list)
    payment_timing: Literal["postpaid", "prepaid_with_trueup"]
    invoice_splitting: Literal["single_invoice", "consolidated_matriz", "proportional_per_cnpj"]
    billing_cnpj: Optional[str] = None
    cnpjs: list[str] = Field(default_factory=list)

    # Parâmetros de política configuráveis
    cutoff_day: int = 26
    minimum_lives: Optional[int] = None
    sla_business_days: Optional[int] = None
    pro_rata_denominator: Literal["actual_month_days", "commercial_30"] = "actual_month_days"
    pro_rata_exit_inclusive: bool = False
    prepaid_trueup_metric: Literal["snapshot_day_26", "daily_average", "active_any_day"] = "snapshot_day_26"
    apportionment_basis: Literal["person_days", "peak_day", "last_day"] = "person_days"
    emission_rule: str = ""
    ambiguities: list[ContractAmbiguity] = Field(default_factory=list)


class SimulationPolicy(BaseModel):
    """Parâmetros simuláveis em tempo real sem alterar os dados originais."""
    date_clock: Literal["data_informada", "data_processamento"] = "data_informada"
    exclude_operational_reversals: bool = True
    deduplicate_across_cnpjs: bool = True
    prepaid_trueup_metric: Optional[Literal["snapshot_day_26", "daily_average", "active_any_day"]] = None
    pro_rata_denominator: Optional[Literal["actual_month_days", "commercial_30"]] = None
    pro_rata_exit_inclusive: Optional[bool] = None
    apportionment_basis: Optional[Literal["person_days", "peak_day", "last_day"]] = None
    override_pricing_model: Optional[Literal["tiered_cliff", "tiered_progressive"]] = None
    include_prepaid_trueup: bool = True


class DailyPoint(BaseModel):
    date: str
    active_vidas: int
    active_titulares: int
    active_dependentes: int
    active_vinculos: int
    entries: int
    exits: int
    plan_changes: int
    by_plan: dict[str, int] = Field(default_factory=dict)
    by_cnpj: dict[str, int] = Field(default_factory=dict)


class InvoiceLineItem(BaseModel):
    tomador: str
    cnpj_tomador: str
    item: str
    base_calculo: str
    quantidade: float
    valor_unitario: float
    valor_item: float
    tipo_linha: Literal["mensalidade", "compensacao_prepago", "minimo_garantido", "rateio_cnpj"] = "mensalidade"
    observacao: str = ""


class FormulaStep(BaseModel):
    step: int
    label: str
    value: str
    detail: str


class BillingCalculationResult(BaseModel):
    cliente: str
    contract_id: str
    competencia: str
    clause_ref: str
    clock_used: str
    counting_method: str
    billing_unit: str
    pricing_model: str
    billable_quantity: float
    raw_quantity: float
    total_amount: float
    effective_unit_price: float
    invoices: list[InvoiceLineItem]
    formula_trace: list[FormulaStep]
    daily_series: list[DailyPoint]
    peak_date: Optional[str] = None
    minimum_applied: bool = False
    reversals_excluded_count: int = 0
    reversals_avoided_amount: float = 0.0
    duplicate_links_prevented: int = 0
    duplicate_avoided_amount: float = 0.0
    trueup_amount: float = 0.0
    policy_notes: list[str] = Field(default_factory=list)


class IssuedInvoiceItem(BaseModel):
    nota_id: str
    cliente: str
    tomador: str
    cnpj_tomador: str
    competencia: str
    data_emissao: str
    contagem_em: str
    item: str
    base_calculo: str
    quantidade: int
    valor_unitario: float
    valor_item: float
    observacao: Optional[str] = None


class AuditGuardrail(BaseModel):
    code: str
    severity: Literal["critical", "warning", "info"]
    cliente: str
    competencia: str
    title: str
    detail: str
    financial_impact: float = 0.0
    pillar_cs: Literal["Retenção", "Atendimento", "Onboarding", "Expansão", "Auditoria"] = "Auditoria"


class ReconciliationClientRow(BaseModel):
    cliente: str
    contract_id: str
    competencia: str
    billed_quantity: float
    billed_amount: float
    billed_notas: list[str]
    snapshot_verified_quantity: float
    human_spreadsheet_error: bool
    human_error_amount: float
    engine_quantity: float
    engine_amount: float
    delta_amount: float  # engine - billed (positivo = subfaturamento/leakage; negativo = cobrança a maior)
    delta_classification: Literal["ok", "overbilled", "underbilled", "rule_mismatch"]
    root_cause: str
    calculation: BillingCalculationResult
    guardrails: list[AuditGuardrail] = Field(default_factory=list)


class PortfolioReconciliationResponse(BaseModel):
    competencia: str
    policy: SimulationPolicy
    total_billed: float
    total_engine: float
    net_delta: float
    total_overbilled_detected: float
    total_revenue_leakage_detected: float
    total_reversals_avoided: float
    total_duplicates_avoided: float
    human_errors_count: int
    rows: list[ReconciliationClientRow]
    guardrails: list[AuditGuardrail]


class DateDiffPerson(BaseModel):
    pessoa_id: str
    tipo: str
    plano: str
    cnpj: str
    razao_social: str
    direction: Literal["saiu", "entrou", "trocou_plano"]
    data_informada: str
    data_processamento: str
    origem: str
    occurred_before_cutoff: bool
    unit_price: float
    monetary_impact: float


class DateDiffResult(BaseModel):
    cliente: str
    contract_id: str
    clause_ref: str
    date_a: str
    clock_a: str
    date_b: str
    clock_b: str
    count_a: int
    count_b: int
    net_diff: int
    count_a_by_plan: dict[str, int]
    count_b_by_plan: dict[str, int]
    total_exits: int
    total_entries: int
    exits_before_or_on_date_a: int
    exits_after_date_a: int
    monetary_impact_total: float
    monetary_impact_before_cutoff: float
    monetary_impact_after_cutoff: float
    people: list[DateDiffPerson]
    summary_text: str


class CsHealthSubscore(BaseModel):
    name: str
    score: int
    max_score: int
    detail: str


class CsAlert(BaseModel):
    id: str
    cliente: str
    pillar: Literal["Retenção", "Atendimento", "Onboarding", "Expansão"]
    severity: Literal["critical", "warning", "opportunity"]
    title: str
    metric_highlight: str
    evidence: str
    recommended_action: str
    financial_at_stake: float = 0.0


class CsAccountHealth(BaseModel):
    cliente: str
    contract_id: str
    segment: str
    active_lives_current: int
    active_titulares_current: int
    lives_change_pct_3m: float
    monthly_revenue_oct: float
    revenue_share_pct: float
    upload_channel: str
    median_lag_days: float
    sla_compliance_pct: Optional[float] = None
    health_score: int
    status: Literal["Crítico", "Atenção", "Saudável", "Expansão"]
    subscores: list[CsHealthSubscore]
    headline: str
    primary_action: str
    alerts_count: int


class CsDashboardResponse(BaseModel):
    reference_date: str
    total_clients: int
    total_cnpjs: int
    total_active_lives: int
    monthly_revenue_oct: float
    revenue_at_risk_amount: float
    revenue_at_risk_pct: float
    overbilling_intercepted_3m: float
    leakage_recovered_3m: float
    prevented_anomalies_3m: float
    critical_alerts_count: int
    accounts: list[CsAccountHealth]
    alerts: list[CsAlert]


class ProgressiveTierInput(BaseModel):
    up_to: Optional[int] = None  # None = infinito
    unit_price: float


class CommercialSimulationRequest(BaseModel):
    cliente: str = "Delta Benefícios"
    simulated_lives: int = 5048
    progressive_tiers: list[ProgressiveTierInput] = Field(
        default_factory=lambda: [
            ProgressiveTierInput(up_to=3000, unit_price=9.80),
            ProgressiveTierInput(up_to=5000, unit_price=9.00),
            ProgressiveTierInput(up_to=10000, unit_price=8.50),
            ProgressiveTierInput(up_to=None, unit_price=8.00),
        ]
    )


class CurvePoint(BaseModel):
    lives: int
    cliff_total: float
    cliff_unit: float
    progressive_total: float
    progressive_unit: float
    difference: float


class CommercialSimulationResponse(BaseModel):
    cliente: str
    current_real_lives_oct: int
    distance_to_cliff: int
    simulated_lives: int
    cliff_at_5000_total: float
    cliff_at_5001_total: float
    cliff_jump_amount: float
    current_cliff_total: float
    current_cliff_effective_unit: float
    proposed_progressive_total: float
    proposed_progressive_effective_unit: float
    monthly_delta_for_client: float
    progressive_breakdown: list[dict]
    curve: list[CurvePoint]
    cs_talking_points: list[str]


class RhResponderRequest(BaseModel):
    cliente: str = "Aurora Logística"
    question: str = "Baixei a nossa base no dia 31 e deu 718 vidas. Vocês cobraram 737. Quero entender essa diferença antes de pagar."
    date_a: str = "2026-10-26 09:00:00"
    clock_a: Literal["data_processamento", "data_informada"] = "data_processamento"
    date_b: str = "2026-10-31 23:59:59"
    clock_b: Literal["data_processamento", "data_informada"] = "data_processamento"
    channel: Literal["email", "whatsapp"] = "email"
    use_llm: bool = True


class RhResponderResponse(BaseModel):
    cliente: str
    question: str
    channel: str
    generated_by: str
    diff: DateDiffResult
    subject: str
    draft_message: str
    internal_cs_guidance: str
    clause_cited: str


class ContractExtractionResponse(BaseModel):
    filename: str
    generated_by: str
    raw_text_excerpt: str
    remuneration_clause_text: str
    extracted_rule: ContractRuleSpec
    detected_ambiguities: list[ContractAmbiguity]
    human_review_checklist: list[str]
