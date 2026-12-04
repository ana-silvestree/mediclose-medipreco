"""Fluxo 'Responder ao RH em 1 Clique' — 100% ancorado nos números do Motor Determinístico."""
from __future__ import annotations

from app.ai.llm_client import generate_text_with_llm
from app.core.billing_engine import fmt_brl
from app.core.ledger import EventLedger, get_ledger
from app.schemas.models import DateDiffResult, RhResponderRequest, RhResponderResponse


def _build_deterministic_message(
    req: RhResponderRequest, diff: DateDiffResult, clause_summary: str
) -> tuple[str, str, str]:
    """Constrói assunto, rascunho pronto para envio ao RH e orientação interna de CS sem qualquer alucinação."""
    plan_a_str = " + ".join(f"{cnt} {pl}" for pl, cnt in diff.count_a_by_plan.items()) or "0"
    plan_b_str = " + ".join(f"{cnt} {pl}" for pl, cnt in diff.count_b_by_plan.items()) or "0"

    # Tratamento explícito quando não há divergência entre as duas datas (evita frase incoerente)
    if diff.net_diff == 0 and diff.total_exits == 0 and diff.total_entries == 0:
        subject = f"Conferência da Fatura ({req.cliente}) — Base Sem Divergência ({diff.count_a})"
        draft = (
            f"Olá, equipe de RH da {req.cliente},\n\n"
            f"Realizei a conferência no nosso histórico de movimentações comparando {diff.date_a[:10]} ({diff.clock_a}) "
            f"e {diff.date_b[:10]} ({diff.clock_b}), e ambos os momentos registram exatamente {diff.count_a} ({plan_a_str}), "
            f"sem entradas ou saídas nesse intervalo.\n\n"
            f"Caso o número na sua planilha interna esteja diferente, vale verificarmos se o filtro usado considerou "
            f"dependentes/titulares, um CNPJ específico ou movimentações com data informada retroativa. "
            f"Pode me confirmar a data exata e o critério do arquivo que você baixou para auditarmos juntos?\n\n"
            f"Um abraço,\nTime de Customer Success · Medipreço"
        )
        guidance = (
            f"Nenhuma diferença encontrada entre {diff.date_a} e {diff.date_b} ({diff.count_a} = {diff.count_b}). "
            "Informação insuficiente para explicar divergência externa: solicitar ao RH a data/hora exata da extração "
            "e confirmar se a conferência foi feita por vidas ou titulares."
        )
        return subject, draft, guidance

    subject = f"Detalhamento da Fatura ({req.cliente}) — Conciliação {diff.count_a} vs {diff.count_b} vidas"

    # Agrupa saídas por data_processamento para explicar lotes semanais com clareza
    proc_dates = sorted({p.data_processamento[:10] for p in diff.people if p.direction == "saiu"})
    proc_str = ", ".join(proc_dates) if proc_dates else "período posterior ao corte"

    if req.channel == "whatsapp":
        draft = (
            f"Olá! Acabei de auditar a diferença entre os números da fatura da {req.cliente} e já tenho o detalhamento exato para você:\n\n"
            f"• Na data de corte contratual ({diff.date_a[:10]}, {diff.clause_ref}), nossa base registrava *{diff.count_a} { 'vidas' if diff.count_a != 1 else 'vida' }* ({plan_a_str}).\n"
            f"• Na posição consultada em {diff.date_b[:10]}, a base estava em *{diff.count_b}* ({plan_b_str}) — uma diferença exata de *{abs(diff.net_diff)} movimentações*.\n"
            f"• Essas *{diff.total_exits} saídas* foram processadas no lote de *{proc_str}* (após o horário de corte da fatura):\n"
            f"  - *{diff.exits_before_or_on_date_a}* desligamentos com data informada até {diff.date_a[:10]} (valor equivalente: *{fmt_brl(diff.monetary_impact_before_cutoff)}*).\n"
            f"  - *{diff.exits_after_date_a}* desligamentos com data posterior a {diff.date_a[:10]} (valor equivalente: *{fmt_brl(diff.monetary_impact_after_cutoff)}*).\n\n"
            f"Estou anexando o *Extrato Auditável* com o ID, plano e data de cada colaborador para facilitar sua conferência. "
            f"Para os {diff.exits_before_or_on_date_a} desligamentos anteriores ao dia {diff.date_a[8:10]}, posso já deixar o crédito de {fmt_brl(diff.monetary_impact_before_cutoff)} lançado de forma transparente na próxima fatura — tudo bem por vocês?"
        )
    else:
        draft = (
            f"Olá, equipe de RH da {req.cliente},\n\n"
            f"Obrigado por nos procurar antes do pagamento! Já realizei a conciliação completa no nosso histórico diário de movimentações e trouxe o detalhamento exato da diferença entre {diff.count_a} e {diff.count_b}:\n\n"
            f"1. Posição na data de corte contratual ({diff.clause_ref} — {diff.date_a[:10]}): {diff.count_a} ({plan_a_str}).\n"
            f"2. Posição na consulta de {diff.date_b[:10]}: {diff.count_b} ({plan_b_str}).\n"
            f"3. Origem exata das {abs(diff.net_diff)} vidas de diferença:\n"
            f"   - Todas as {diff.total_exits} saídas entraram no processamento do dia {proc_str} (após o corte da nota).\n"
            f"   - Dessas, {diff.exits_before_or_on_date_a} tinham data de desligamento informada até {diff.date_a[:10]} (impacto de {fmt_brl(diff.monetary_impact_before_cutoff)}).\n"
            f"   - As outras {diff.exits_after_date_a} ocorreram após {diff.date_a[:10]} (impacto de {fmt_brl(diff.monetary_impact_after_cutoff)}), sendo elegíveis até o fechamento.\n\n"
            f"Encaminho em anexo o Extrato Auditável completo (ID do beneficiário, plano, data de desligamento e data de processamento) para conferência direta pelo time financeiro.\n\n"
            f"Próximo passo sugerido: para não travar o fluxo de vocês, podemos manter a nota atual e aplicar automaticamente uma linha de ajuste a crédito de {fmt_brl(diff.monetary_impact_before_cutoff)} referente aos {diff.exits_before_or_on_date_a} desligamentos anteriores ao corte na próxima competência — além de combinarmos o envio da carga semanal até o dia 25 para evitar essa defasagem nos próximos meses.\n\n"
            f"Fico à disposição para revisarmos juntos em uma call rápida se precisarem.\n"
            f"Um abraço,\nTime de Customer Success · Medipreço"
        )

    guidance = (
        f"Cláusula aplicável: {diff.clause_ref} ({clause_summary[:180]}...). "
        f"Política recomendada de CS: validar ausência de uso no app para as {diff.exits_before_or_on_date_a} saídas ≤ {diff.date_a[:10]} "
        f"e conceder crédito transparente de {fmt_brl(diff.monetary_impact_before_cutoff)} na competência seguinte sem cancelar NF, "
        f"aproveitando o contato para checar o contexto da conta."
    )
    return subject, draft, guidance


def generate_rh_response(
    req: RhResponderRequest, ledger: Optional[EventLedger] = None
) -> RhResponderResponse:
    ledger = ledger or get_ledger()
    rule = ledger.get_rule(req.cliente)
    diff = ledger.diff_between_dates(
        cliente=req.cliente,
        date_a=req.date_a,
        clock_a=req.clock_a,
        date_b=req.date_b,
        clock_b=req.clock_b,
        exclude_reversals=True,
    )

    subject, det_draft, guidance = _build_deterministic_message(req, diff, rule.clause_summary)
    generated_by = "offline_deterministic"
    final_draft = det_draft

    if req.use_llm:
        system_prompt = (
            "Você é uma especialista sênior de Customer Success da Medipreço respondendo ao RH de um cliente B2B. "
            "REGRAS ESTRITAS: (1) Use EXCLUSIVAMENTE os números verificados fornecidos abaixo — NUNCA altere, arredonde ou invente qualquer número, data ou valor em reais; "
            "(2) Seja empática, transparente, objetiva e consultiva; (3) Escreva em português do Brasil adequado ao canal solicitado."
        )
        user_prompt = (
            f"PERGUNTA DO RH: {req.question}\n"
            f"CANAL: {req.channel}\n"
            f"CLÁUSULA CONTRATUAL ({rule.clause_ref}): {rule.clause_summary}\n"
            f"FATOS DETERMINÍSTICOS VERIFICADOS:\n"
            f"- Posição corte ({diff.date_a}): {diff.count_a} ({diff.count_a_by_plan})\n"
            f"- Posição comparada ({diff.date_b}): {diff.count_b} ({diff.count_b_by_plan})\n"
            f"- Diferença líquida: {diff.net_diff} ({diff.total_exits} saídas, {diff.total_entries} entradas)\n"
            f"- Saídas com data_informada <= {diff.date_a[:10]}: {diff.exits_before_or_on_date_a} (impacto {fmt_brl(diff.monetary_impact_before_cutoff)})\n"
            f"- Saídas com data_informada > {diff.date_a[:10]}: {diff.exits_after_date_a} (impacto {fmt_brl(diff.monetary_impact_after_cutoff)})\n"
            f"- Resumo: {diff.summary_text}\n\n"
            f"Redija a mensagem final pronta para o CS enviar ao RH."
        )
        llm_text, provider = generate_text_with_llm(system_prompt, user_prompt, temperature=0.2)
        if llm_text:
            final_draft = llm_text
            generated_by = provider

    return RhResponderResponse(
        cliente=req.cliente,
        question=req.question,
        channel=req.channel,
        generated_by=generated_by,
        diff=diff,
        subject=subject,
        draft_message=final_draft,
        internal_cs_guidance=guidance,
        clause_cited=rule.clause_ref,
    )
