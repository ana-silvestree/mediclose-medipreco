import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { api, formatBRL, formatInt } from '../api';
import type { PortfolioReconciliationResponse, SimulationPolicy } from '../types';

interface Props {
  onOpenClient: (cliente: string) => void;
}

export const ClosingAuditPage: React.FC<Props> = ({ onOpenClient }) => {
  const [competencia, setCompetencia] = useState('2026-10');
  const [policy, setPolicy] = useState<SimulationPolicy>({
    date_clock: 'data_informada',
    exclude_operational_reversals: true,
    deduplicate_across_cnpjs: true,
    include_prepaid_trueup: true,
  });
  const [data, setData] = useState<PortfolioReconciliationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [expandedClient, setExpandedClient] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    api
      .reconcileMonth(competencia, policy)
      .then((res) => {
        if (alive) setData(res);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [competencia, policy]);

  return (
    <div className="space-y-6">
      {/* Cabeçalho + Travas Interativas do Motor Determinístico */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-xl font-bold text-navy-900">
              Fechamento Mensal &amp; Conciliação (Foto Atual vs. Motor Determinístico)
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Teste ao vivo as travas do motor determinístico: desligue o isolamento de estornos ou a deduplicação multi-CNPJ para ver o impacto imediato em reais.
            </p>
          </div>
          <div className="flex gap-1.5">
            {['2026-08', '2026-09', '2026-10', '2026-11'].map((m) => (
              <button
                key={m}
                onClick={() => setCompetencia(m)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  competencia === m
                    ? 'bg-navy-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {/* Painel de Políticas e Travas */}
        <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-4">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-slate-500">
              <SlidersHorizontal className="h-3.5 w-3.5 text-medi-600" /> Relógio do Motor
            </div>
            <select
              value={policy.date_clock}
              onChange={(e) =>
                setPolicy({ ...policy, date_clock: e.target.value as 'data_informada' | 'data_processamento' })
              }
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-navy-900"
            >
              <option value="data_informada">Data Informada (Fato Real)</option>
              <option value="data_processamento">Data de Processamento</option>
            </select>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg bg-white p-2.5 ring-1 ring-slate-200">
            <input
              type="checkbox"
              checked={policy.exclude_operational_reversals}
              onChange={(e) => setPolicy({ ...policy, exclude_operational_reversals: e.target.checked })}
              className="mt-0.5 h-4 w-4 accent-medi-600"
            />
            <div>
              <div className="text-xs font-bold text-navy-900">Isolar Estornos (Suporte)</div>
              <div className="text-[11px] text-slate-500">Exclui 600 vidas erradas na Delta (Out)</div>
            </div>
          </label>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg bg-white p-2.5 ring-1 ring-slate-200">
            <input
              type="checkbox"
              checked={policy.deduplicate_across_cnpjs}
              onChange={(e) => setPolicy({ ...policy, deduplicate_across_cnpjs: e.target.checked })}
              className="mt-0.5 h-4 w-4 accent-medi-600"
            />
            <div>
              <div className="text-xs font-bold text-navy-900">Deduplicar Multi-CNPJ</div>
              <div className="text-[11px] text-slate-500">Evita dupla contagem nas 126 transf. Cedro</div>
            </div>
          </label>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg bg-white p-2.5 ring-1 ring-slate-200">
            <input
              type="checkbox"
              checked={policy.include_prepaid_trueup}
              onChange={(e) => setPolicy({ ...policy, include_prepaid_trueup: e.target.checked })}
              className="mt-0.5 h-4 w-4 accent-medi-600"
            />
            <div>
              <div className="text-xs font-bold text-navy-900">Compensação Pré-Paga</div>
              <div className="text-[11px] text-slate-500">Aplica Cláusula 4.4 (Bravo)</div>
            </div>
          </label>
        </div>
      </div>

      {/* KPIs da Competência */}
      {data && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="text-xs font-semibold text-slate-500">Faturado Hoje (Foto / Planilha)</div>
            <div className="mt-1 text-2xl font-extrabold text-slate-800">{formatBRL(data.total_billed)}</div>
            <div className="text-[11px] text-slate-500">Soma exata de notas_emitidas ({competencia})</div>
          </div>
          <div className="rounded-2xl border border-medi-500/40 bg-medi-50/40 p-4 shadow-sm">
            <div className="text-xs font-semibold text-medi-700">Auditado pelo Motor MediClose</div>
            <div className="mt-1 text-2xl font-extrabold text-medi-700">{formatBRL(data.total_engine)}</div>
            <div className="text-[11px] text-medi-800">
              Diferença líquida: <strong>{data.net_delta >= 0 ? '+' : ''}{formatBRL(data.net_delta)}</strong>
            </div>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4 shadow-sm">
            <div className="text-xs font-semibold text-amber-800">Cobrança a Maior / Leakage</div>
            <div className="mt-1 text-lg font-extrabold text-amber-900">
              −{formatBRL(data.total_overbilled_detected)} / +{formatBRL(data.total_revenue_leakage_detected)}
            </div>
            <div className="text-[11px] text-amber-900/80">
              Erros humanos de planilha: <strong>{data.human_errors_count}</strong>
            </div>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 shadow-sm">
            <div className="text-xs font-semibold text-emerald-800">Anomalias Travadas na Competência</div>
            <div className="mt-1 text-2xl font-extrabold text-emerald-800">
              {formatBRL(data.total_reversals_avoided + data.total_duplicates_avoided)}
            </div>
            <div className="text-[11px] text-emerald-900/80">
              Estornos: {formatBRL(data.total_reversals_avoided)} · Duplicidades: {formatBRL(data.total_duplicates_avoided)}
            </div>
          </div>
        </div>
      )}

      {/* Tabela de Conciliação Cliente a Cliente */}
      {data && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h3 className="text-base font-bold text-navy-900">
              Conciliação Auditável — Competência {competencia} {loading ? '(recalculando...)' : ''}
            </h3>
            <span className="text-xs text-slate-500">Clique em uma linha para inspecionar a fórmula passo a passo</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Cliente / Contrato</th>
                  <th className="px-4 py-3 text-right">Faturado (Foto)</th>
                  <th className="px-4 py-3 text-right">Motor MediClose</th>
                  <th className="px-4 py-3 text-right">Diferença</th>
                  <th className="px-4 py-3">Diagnóstico / Causa-Raiz</th>
                  <th className="px-4 py-3 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.rows.map((row) => {
                  const isOpen = expandedClient === row.cliente;
                  return (
                    <React.Fragment key={row.cliente}>
                      <tr
                        className="cursor-pointer transition hover:bg-slate-50"
                        onClick={() => setExpandedClient(isOpen ? null : row.cliente)}
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2">
                            {isOpen ? (
                              <ChevronUp className="h-4 w-4 text-slate-400" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-slate-400" />
                            )}
                            <div>
                              <div className="font-bold text-navy-900">{row.cliente}</div>
                              <div className="font-mono text-[10px] text-slate-500">
                                {row.contract_id} · {row.billed_notas.join(', ')}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="font-semibold text-slate-800">{formatBRL(row.billed_amount)}</div>
                          <div className="text-[11px] text-slate-500">{formatInt(row.billed_quantity)} unid.</div>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="font-bold text-medi-700">{formatBRL(row.engine_amount)}</div>
                          <div className="text-[11px] text-slate-500">
                            {formatInt(row.engine_quantity)} {row.calculation.billing_unit}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <span
                            className={`inline-block rounded-lg px-2 py-1 font-mono text-xs font-bold ${
                              Math.abs(row.delta_amount) < 0.05
                                ? 'bg-emerald-50 text-emerald-700'
                                : row.delta_amount < 0
                                  ? 'bg-rose-50 text-rose-700'
                                  : 'bg-sky-50 text-sky-700'
                            }`}
                          >
                            {row.delta_amount > 0 ? '+' : ''}
                            {formatBRL(row.delta_amount)}
                          </span>
                        </td>
                        <td className="max-w-md px-4 py-3.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {row.human_spreadsheet_error && (
                              <span className="inline-flex items-center gap-1 rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                <ShieldAlert className="h-3 w-3" /> ERRO HUMANO PLANILHA
                              </span>
                            )}
                            {row.calculation.minimum_applied && (
                              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                                MÍNIMO GARANTIDO 500
                              </span>
                            )}
                            {row.calculation.reversals_excluded_count > 0 && (
                              <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-900">
                                ESTORNO ISOLADO (-{row.calculation.reversals_excluded_count})
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[11px] leading-snug text-slate-600">{row.root_cause}</p>
                        </td>
                        <td className="px-4 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => onOpenClient(row.cliente)}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-navy-900 hover:bg-slate-100"
                          >
                            Dossiê
                          </button>
                        </td>
                      </tr>

                      {isOpen && (
                        <tr className="bg-slate-50/80">
                          <td colSpan={6} className="px-6 py-4">
                            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                              <div>
                                <div className="text-[11px] font-bold uppercase text-slate-500">
                                  Passos do Motor Determinístico ({row.calculation.clause_ref})
                                </div>
                                <div className="mt-2 space-y-1.5">
                                  {row.calculation.formula_trace.map((st) => (
                                    <div key={st.step} className="rounded-lg bg-white p-2.5 text-xs ring-1 ring-slate-200">
                                      <div className="flex justify-between font-semibold text-navy-900">
                                        <span>
                                          {st.step}. {st.label}
                                        </span>
                                        <span className="font-mono text-medi-700">{st.value}</span>
                                      </div>
                                      <div className="mt-0.5 text-[11px] text-slate-600">{st.detail}</div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                              <div>
                                <div className="text-[11px] font-bold uppercase text-slate-500">
                                  Itens de NF Gerados &amp; Guardiões ({row.guardrails.length})
                                </div>
                                <div className="mt-2 space-y-1.5">
                                  {row.calculation.invoices.map((inv, idx) => (
                                    <div
                                      key={idx}
                                      className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-xs ring-1 ring-slate-200"
                                    >
                                      <div>
                                        <div className="font-semibold text-navy-900">
                                          {inv.tomador} · {inv.item}
                                        </div>
                                        <div className="text-[11px] text-slate-500">{inv.observacao}</div>
                                      </div>
                                      <div className="font-bold text-navy-900">{formatBRL(inv.valor_item)}</div>
                                    </div>
                                  ))}
                                  {row.guardrails.map((g, gi) => (
                                    <div
                                      key={gi}
                                      className={`flex items-start gap-2 rounded-lg p-2.5 text-xs ${
                                        g.severity === 'critical'
                                          ? 'bg-rose-50 text-rose-900 ring-1 ring-rose-200'
                                          : g.severity === 'warning'
                                            ? 'bg-amber-50 text-amber-900 ring-1 ring-amber-200'
                                            : 'bg-sky-50 text-sky-900 ring-1 ring-sky-200'
                                      }`}
                                    >
                                      {g.severity === 'critical' ? (
                                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                                      ) : (
                                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                                      )}
                                      <div>
                                        <div className="font-bold">{g.title}</div>
                                        <div className="text-[11px] opacity-90">{g.detail}</div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Resumo de Guardiões */}
      {data && data.guardrails.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
            <CheckCircle2 className="h-4 w-4 text-medi-600" />
            Guardiões Automáticos Pré-Emissão Disparados em {competencia} ({data.guardrails.length})
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            {data.guardrails.map((g, i) => (
              <div key={i} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-navy-900">{g.cliente}</span>
                  <span className="rounded bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600 ring-1 ring-slate-200">
                    {g.pillar_cs}
                  </span>
                </div>
                <div className="mt-1 font-semibold text-slate-800">{g.title}</div>
                <p className="mt-0.5 text-[11px] text-slate-600">{g.detail}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
