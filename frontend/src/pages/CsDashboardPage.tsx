import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { CsAccountHealth, CsAlert, CsDashboardResponse } from '../types';
import { formatBRL, formatInt } from '../api';

interface Props {
  data: CsDashboardResponse;
  onOpenClientDossier: (cliente: string, openRhResponder?: boolean) => void;
  onOpenCommercialSimulator: () => void;
  onOpenClosingAudit: () => void;
}

const statusStyle: Record<CsAccountHealth['status'], string> = {
  Crítico: 'bg-rose-50 text-rose-700 border-rose-200',
  Atenção: 'bg-amber-50 text-amber-800 border-amber-200',
  Saudável: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Expansão: 'bg-teal-50 text-teal-700 border-teal-200',
};

const pillarStyle: Record<CsAlert['pillar'], string> = {
  Retenção: 'bg-rose-100 text-rose-800',
  Atendimento: 'bg-sky-100 text-sky-800',
  Onboarding: 'bg-amber-100 text-amber-800',
  Expansão: 'bg-emerald-100 text-emerald-800',
};

export const CsDashboardPage: React.FC<Props> = ({
  data,
  onOpenClientDossier,
  onOpenCommercialSimulator,
  onOpenClosingAudit,
}) => {
  const [pillarFilter, setPillarFilter] = useState<string>('Todos');
  const [expandedAccount, setExpandedAccount] = useState<string | null>(null);

  const filteredAlerts = useMemo(() => {
    if (pillarFilter === 'Todos') return data.alerts;
    return data.alerts.filter((a) => a.pillar === pillarFilter);
  }, [data.alerts, pillarFilter]);

  return (
    <div className="space-y-6">
      {/* Banner de destaque dos 2 fluxos interativos */}
      <div className="rounded-2xl bg-gradient-to-r from-navy-900 via-navy-800 to-teal-900 p-6 text-white shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-teal-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              Motor Determinístico Auditável · Base até {data.reference_date}
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-tight">
              Painel de Customer Success &amp; Saúde da Carteira
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-slate-200">
              Visão proativa conectando o histórico completo de movimentações (&ldquo;vídeo&rdquo;) à
              acurácia do faturamento, retenção de receita (GRR) e oportunidades reais de expansão.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => onOpenClientDossier('Aurora Logística', true)}
              className="inline-flex items-center gap-2 rounded-xl bg-medi-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-medi-600"
            >
              <Sparkles className="h-4 w-4" />
              Responder ao RH em 1 Clique (Aurora 737 vs 718)
            </button>
            <button
              onClick={onOpenCommercialSimulator}
              className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/20"
            >
              <TrendingUp className="h-4 w-4" />
              Simulador Cliff vs Progressiva (Delta)
            </button>
          </div>
        </div>
      </div>

      {/* 4 KPIs Executivos */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wide text-slate-500">
            <span>Carteira Monitorada</span>
            <Users className="h-4 w-4 text-medi-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-navy-900">
            {formatInt(data.total_active_lives)} <span className="text-sm font-medium text-slate-500">vidas</span>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            {data.total_clients} contratos · {data.total_cnpjs} CNPJs · Out/26:{' '}
            <strong className="text-slate-800">{formatBRL(data.monthly_revenue_oct)}</strong>
          </p>
        </div>

        <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wide text-rose-700">
            <span>Receita em Alerta Crítico</span>
            <ShieldAlert className="h-4 w-4 text-rose-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-rose-700">
            {formatBRL(data.revenue_at_risk_amount)}{' '}
            <span className="text-sm font-semibold">({data.revenue_at_risk_pct}%)</span>
          </div>
          <p className="mt-1 text-xs text-rose-800/80">
            Contas críticas:{' '}
            {data.accounts
              .filter((a) => a.status === 'Crítico')
              .map((a) => a.cliente)
              .join(' + ') || 'Nenhuma'}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wide text-amber-800">
            <span>Cobrança a Maior Detectada</span>
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-900">
            {formatBRL(data.overbilling_intercepted_3m)}
          </div>
          <p className="mt-1 text-xs text-amber-900/80">
            Ago–Out/26 · Inclui erro de R$ 2.505 na Bravo + faixa da Delta
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wide text-emerald-800">
            <span>Anomalias &amp; Leakage Protegidos</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-800">
            {formatBRL(data.prevented_anomalies_3m + data.leakage_recovered_3m)}
          </div>
          <p className="mt-1 text-xs text-emerald-900/80">
            {formatBRL(data.prevented_anomalies_3m)} travados (estorno + duplic.) +{' '}
            {formatBRL(data.leakage_recovered_3m)} leakage
          </p>
        </div>
      </div>

      {/* Tabela de Health Score das 6 contas */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-6 py-4">
          <div>
            <h3 className="text-base font-bold text-navy-900">
              Billing Health Score da Carteira (Prioridade de CS)
            </h3>
            <p className="text-xs text-slate-500">
              Score determinístico 0–100 (Base 35 + Operação/SLA 25 + Acurácia 25 + Risco Contratual 15). Clique na conta para decompor.
            </p>
          </div>
          <button
            onClick={onOpenClosingAudit}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-navy-900 transition hover:bg-slate-100"
          >
            Ver Conciliação Financeira Completa <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {data.accounts.map((acc) => {
            const isOpen = expandedAccount === acc.cliente;
            return (
              <div key={acc.cliente} className="px-6 py-4 transition hover:bg-slate-50/70">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div
                    className="flex-1 cursor-pointer"
                    onClick={() => setExpandedAccount(isOpen ? null : acc.cliente)}
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-sm font-bold text-navy-900">{acc.cliente}</span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-mono text-slate-600">
                        {acc.contract_id}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusStyle[acc.status]}`}
                      >
                        {acc.status} · {acc.health_score}/100
                      </span>
                      <span className="text-xs text-slate-500">{acc.segment}</span>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-700">{acc.headline}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                      <span>
                        Vidas hoje: <strong className="text-slate-800">{formatInt(acc.active_lives_current)}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        Tendência 3m:
                        <strong
                          className={
                            acc.lives_change_pct_3m < -5
                              ? 'text-rose-600'
                              : acc.lives_change_pct_3m > 5
                                ? 'text-emerald-600'
                                : 'text-slate-800'
                          }
                        >
                          {acc.lives_change_pct_3m < 0 ? (
                            <TrendingDown className="mr-0.5 inline h-3.5 w-3.5" />
                          ) : (
                            <TrendingUp className="mr-0.5 inline h-3.5 w-3.5" />
                          )}
                          {acc.lives_change_pct_3m > 0 ? '+' : ''}
                          {acc.lives_change_pct_3m}%
                        </strong>
                      </span>
                      <span>
                        Fat. Out/26: <strong className="text-slate-800">{formatBRL(acc.monthly_revenue_oct)}</strong> (
                        {acc.revenue_share_pct}%)
                      </span>
                      <span>
                        Canal: <strong className="text-slate-800">{acc.upload_channel}</strong> (lag mediano{' '}
                        {acc.median_lag_days}d)
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {acc.cliente === 'Delta Benefícios' && (
                      <button
                        onClick={onOpenCommercialSimulator}
                        className="rounded-lg border border-medi-600 bg-medi-50 px-3 py-1.5 text-xs font-semibold text-medi-700 transition hover:bg-medi-100"
                      >
                        Simular Tabela Progressiva
                      </button>
                    )}
                    {acc.cliente === 'Aurora Logística' && (
                      <button
                        onClick={() => onOpenClientDossier(acc.cliente, true)}
                        className="rounded-lg bg-medi-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-medi-700"
                      >
                        Responder ao RH (737 vs 718)
                      </button>
                    )}
                    <button
                      onClick={() => onOpenClientDossier(acc.cliente, false)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 transition hover:bg-slate-100"
                    >
                      Abrir Dossiê
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-4">
                    {acc.subscores.map((sub) => (
                      <div key={sub.name} className="rounded-lg bg-white p-3 shadow-sm">
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                          <span>{sub.name}</span>
                          <span className="text-navy-900">
                            {sub.score}/{sub.max_score}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-medi-600"
                            style={{ width: `${Math.round((sub.score / sub.max_score) * 100)}%` }}
                          />
                        </div>
                        <p className="mt-2 text-[11px] leading-relaxed text-slate-600">{sub.detail}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Feed de Alertas Proativos de CS */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div>
            <h3 className="text-base font-bold text-navy-900">
              Alertas Proativos &amp; Playbooks de Customer Success ({filteredAlerts.length})
            </h3>
            <p className="text-xs text-slate-500">
              Sinais extraídos automaticamente do histórico de eventos antes da emissão da nota ou reclamação do RH.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['Todos', 'Retenção', 'Atendimento', 'Onboarding', 'Expansão'].map((p) => (
              <button
                key={p}
                onClick={() => setPillarFilter(p)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  pillarFilter === p
                    ? 'bg-navy-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 p-6 lg:grid-cols-2">
          {filteredAlerts.map((alert) => (
            <div
              key={alert.id}
              className={`rounded-xl border p-4 ${
                alert.severity === 'critical'
                  ? 'border-rose-200 bg-rose-50/30'
                  : alert.severity === 'warning'
                    ? 'border-amber-200 bg-amber-50/30'
                    : 'border-emerald-200 bg-emerald-50/30'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${pillarStyle[alert.pillar]}`}>
                    {alert.pillar}
                  </span>
                  <span className="text-xs font-bold text-navy-900">{alert.cliente}</span>
                </div>
                <span className="rounded-md bg-white px-2 py-0.5 text-xs font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200">
                  {alert.metric_highlight}
                </span>
              </div>
              <h4 className="mt-2 text-sm font-bold text-slate-900">{alert.title}</h4>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{alert.evidence}</p>
              <div className="mt-3 rounded-lg bg-white/90 p-2.5 text-xs text-slate-700 ring-1 ring-slate-200/70">
                <strong className="text-navy-900">Ação recomendada de CS:</strong> {alert.recommended_action}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
