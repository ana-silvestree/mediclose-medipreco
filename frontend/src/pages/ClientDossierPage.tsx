import React, { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  Mail,
  MessageSquare,
  Printer,
  Send,
  Sparkles,
} from 'lucide-react';
import { api, formatBRL, formatInt } from '../api';
import type {
  BillingCalculationResult,
  ContractRuleSpec,
  RhResponderResponse,
  SimulationPolicy,
} from '../types';

interface Props {
  contracts: ContractRuleSpec[];
  initialClient: string;
  autoRunRhResponder?: boolean;
}

const DEFAULT_POLICY: SimulationPolicy = {
  date_clock: 'data_informada',
  exclude_operational_reversals: true,
  deduplicate_across_cnpjs: true,
  include_prepaid_trueup: true,
};

export const ClientDossierPage: React.FC<Props> = ({
  contracts,
  initialClient,
  autoRunRhResponder = false,
}) => {
  const [cliente, setCliente] = useState(initialClient || 'Aurora Logística');
  const [competencia, setCompetencia] = useState('2026-10');
  const [policy, setPolicy] = useState<SimulationPolicy>(DEFAULT_POLICY);
  const [calc, setCalc] = useState<BillingCalculationResult | null>(null);
  const [loadingCalc, setLoadingCalc] = useState(false);

  // Fluxo "Responder ao RH em 1 Clique"
  const [rhQuestion, setRhQuestion] = useState(
    'Baixei a nossa base no dia 31 e deu 718 vidas. Vocês cobraram 737. Quero entender essa diferença antes de pagar.',
  );
  const [dateA, setDateA] = useState('2026-10-26 09:00:00');
  const [clockA, setClockA] = useState<'data_processamento' | 'data_informada'>('data_processamento');
  const [dateB, setDateB] = useState('2026-10-31 23:59:59');
  const [clockB, setClockB] = useState<'data_processamento' | 'data_informada'>('data_processamento');
  const [channel, setChannel] = useState<'email' | 'whatsapp'>('email');
  const [rhResult, setRhResult] = useState<RhResponderResponse | null>(null);
  const [loadingRh, setLoadingRh] = useState(false);
  const [copied, setCopied] = useState(false);

  const activeRule = contracts.find((c) => c.cliente === cliente) || contracts[0];

  useEffect(() => {
    if (initialClient) setCliente(initialClient);
  }, [initialClient]);

  useEffect(() => {
    let alive = true;
    setLoadingCalc(true);
    api
      .calculateClient(cliente, competencia, policy)
      .then((res) => {
        if (alive) setCalc(res);
      })
      .finally(() => {
        if (alive) setLoadingCalc(false);
      });
    return () => {
      alive = false;
    };
  }, [cliente, competencia, policy]);

  const handleGenerateRhResponse = async (overrideClient?: string) => {
    const target = overrideClient || cliente;
    setLoadingRh(true);
    try {
      const res = await api.respondToRh({
        cliente: target,
        question: rhQuestion,
        date_a: dateA,
        clock_a: clockA,
        date_b: dateB,
        clock_b: clockB,
        channel,
        use_llm: true,
      });
      setRhResult(res);
    } finally {
      setLoadingRh(false);
    }
  };

  useEffect(() => {
    if (autoRunRhResponder && cliente === 'Aurora Logística') {
      handleGenerateRhResponse('Aurora Logística');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRunRhResponder, cliente]);

  const handleCopy = () => {
    if (!rhResult) return;
    navigator.clipboard.writeText(rhResult.draft_message);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const applyPreset = (preset: 'aurora_case' | 'estrela_retro' | 'cedro_transfer') => {
    if (preset === 'aurora_case') {
      setCliente('Aurora Logística');
      setCompetencia('2026-10');
      setRhQuestion(
        'Baixei a nossa base no dia 31 e deu 718 vidas. Vocês cobraram 737. Quero entender essa diferença antes de pagar.',
      );
      setDateA('2026-10-26 09:00:00');
      setClockA('data_processamento');
      setDateB('2026-10-31 23:59:59');
      setClockB('data_processamento');
    } else if (preset === 'estrela_retro') {
      setCliente('Estrela Indústria');
      setCompetencia('2026-10');
      setRhQuestion(
        'Enviamos os desligamentos de outubro no arquivo do dia 05/11. Por que a nota veio com 510 vidas em vez da nossa base real do dia 26/10?',
      );
      setDateA('2026-10-26 09:00:00');
      setClockA('data_processamento');
      setDateB('2026-10-26');
      setClockB('data_informada');
    } else {
      setCliente('Grupo Cedro');
      setCompetencia('2026-10');
      setRhQuestion(
        'Transferimos colaboradores da Cedro Lojas Sul para a Cedro Distribuição em outubro. Por que os valores por CNPJ mudaram e houve dupla cobrança?',
      );
      setDateA('2026-10-02');
      setClockA('data_informada');
      setDateB('2026-10-26');
      setClockB('data_informada');
    }
  };

  return (
    <div className="space-y-6">
      {/* Barra de seleção do Cliente + Competência */}
      <div className="no-print flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Cliente (Contrato)
            </label>
            <select
              value={cliente}
              onChange={(e) => {
                setCliente(e.target.value);
                setRhResult(null);
              }}
              className="mt-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-navy-900 focus:border-medi-600 focus:outline-none"
            >
              {contracts.map((c) => (
                <option key={c.cliente} value={c.cliente}>
                  {c.cliente} ({c.contract_id})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Competência
            </label>
            <select
              value={competencia}
              onChange={(e) => setCompetencia(e.target.value)}
              className="mt-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-navy-900 focus:border-medi-600 focus:outline-none"
            >
              <option value="2026-08">2026-08 (Agosto)</option>
              <option value="2026-09">2026-09 (Setembro)</option>
              <option value="2026-10">2026-10 (Outubro)</option>
              {cliente === 'Bravo Tecnologia' && <option value="2026-11">2026-11 (Novembro Pré-pago)</option>}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Relógio Temporal
            </label>
            <select
              value={policy.date_clock}
              onChange={(e) =>
                setPolicy({ ...policy, date_clock: e.target.value as 'data_informada' | 'data_processamento' })
              }
              className="mt-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800"
            >
              <option value="data_informada">Data Informada (Negócio)</option>
              <option value="data_processamento">Data de Processamento (Sistema)</option>
            </select>
          </div>

          {/* Controles de ambiguidade específicos do modelo contratual */}
          {activeRule?.counting_method === 'monthly_peak' && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Critério de Rateio Multi-CNPJ
              </label>
              <select
                value={policy.apportionment_basis || 'person_days'}
                onChange={(e) =>
                  setPolicy({
                    ...policy,
                    apportionment_basis: e.target.value as 'person_days' | 'peak_day' | 'last_day',
                  })
                }
                className="mt-1 rounded-xl border border-medi-500 bg-medi-50 px-3 py-2 text-sm font-semibold text-medi-700"
              >
                <option value="person_days">Dias-vida do mês (Recomendado)</option>
                <option value="peak_day">Proporção no dia do pico</option>
                <option value="last_day">Proporção no último dia</option>
              </select>
            </div>
          )}

          {activeRule?.payment_timing === 'prepaid_with_trueup' && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Métrica True-Up (Cláusula 4.4)
              </label>
              <select
                value={policy.prepaid_trueup_metric || 'snapshot_day_26'}
                onChange={(e) =>
                  setPolicy({
                    ...policy,
                    prepaid_trueup_metric: e.target.value as 'snapshot_day_26' | 'daily_average' | 'active_any_day',
                  })
                }
                className="mt-1 rounded-xl border border-medi-500 bg-medi-50 px-3 py-2 text-sm font-semibold text-medi-700"
              >
                <option value="snapshot_day_26">Posição dia 26 (Recomendado)</option>
                <option value="daily_average">Média diária (Pró-rata)</option>
                <option value="active_any_day">Ativos por ≥1 dia no mês</option>
              </select>
            </div>
          )}

          {activeRule?.counting_method === 'pro_rata_day' && (
            <div className="flex items-center gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Convenção Pró-Rata
                </label>
                <select
                  value={policy.pro_rata_exit_inclusive ? 'inclusive' : 'exclusive'}
                  onChange={(e) =>
                    setPolicy({ ...policy, pro_rata_exit_inclusive: e.target.value === 'inclusive' })
                  }
                  className="mt-1 rounded-xl border border-medi-500 bg-medi-50 px-3 py-2 text-sm font-semibold text-medi-700"
                >
                  <option value="exclusive">Exclusivo dia de saída (Padrão)</option>
                  <option value="inclusive">Inclusivo dia de saída</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Divisor
                </label>
                <select
                  value={policy.pro_rata_denominator || 'actual_month_days'}
                  onChange={(e) =>
                    setPolicy({
                      ...policy,
                      pro_rata_denominator: e.target.value as 'actual_month_days' | 'commercial_30',
                    })
                  }
                  className="mt-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800"
                >
                  <option value="actual_month_days">Dias reais do mês</option>
                  <option value="commercial_30">Mês comercial (30d)</option>
                </select>
              </div>
            </div>
          )}
        </div>

        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-100"
        >
          <Printer className="h-4 w-4" /> Imprimir / Salvar Extrato PDF
        </button>
      </div>

      {/* MOMENTO UAU #1: Responder ao RH em 1 Clique */}
      <div className="rounded-2xl border-2 border-medi-500/40 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-medi-50 px-2.5 py-0.5 text-xs font-bold text-medi-700">
              <Sparkles className="h-3.5 w-3.5" /> Fluxo de Customer Success · Explicabilidade Instantânea
            </div>
            <h3 className="mt-1 text-lg font-bold text-navy-900">
              Responder ao RH em 1 Clique — Auditoria entre Datas
            </h3>
            <p className="text-xs text-slate-500">
              Compara exatamente a base entre duas datas, isola cada colaborador que entrou ou saiu, calcula o valor em reais e redige a resposta pronta para envio.
            </p>
          </div>

          <div className="no-print flex flex-wrap gap-1.5">
            <button
              onClick={() => applyPreset('aurora_case')}
              className="rounded-lg bg-medi-50 px-2.5 py-1.5 text-xs font-semibold text-medi-700 ring-1 ring-medi-500/30 hover:bg-medi-100"
            >
              Caso Real: Aurora (737 vs 718)
            </button>
            <button
              onClick={() => applyPreset('estrela_retro')}
              className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
            >
              Caso Real: Estrela (510 vs 478)
            </button>
            <button
              onClick={() => applyPreset('cedro_transfer')}
              className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
            >
              Caso Real: Grupo Cedro (Out)
            </button>
          </div>
        </div>

        <div className="no-print mt-4 grid grid-cols-1 gap-3 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <label className="block text-xs font-semibold text-slate-600">Pergunta / Contestação do RH</label>
            <input
              type="text"
              value={rhQuestion}
              onChange={(e) => setRhQuestion(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-medi-600 focus:outline-none"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-slate-600">Data A (Fatura / Corte)</label>
            <input
              type="text"
              value={dateA}
              onChange={(e) => setDateA(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-2 font-mono text-xs text-slate-800"
            />
            <select
              value={clockA}
              onChange={(e) => setClockA(e.target.value as 'data_processamento' | 'data_informada')}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-600"
            >
              <option value="data_processamento">processamento</option>
              <option value="data_informada">informada</option>
            </select>
          </div>
          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-slate-600">Data B (Base do RH)</label>
            <input
              type="text"
              value={dateB}
              onChange={(e) => setDateB(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-2 font-mono text-xs text-slate-800"
            />
            <select
              value={clockB}
              onChange={(e) => setClockB(e.target.value as 'data_processamento' | 'data_informada')}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-600"
            >
              <option value="data_processamento">processamento</option>
              <option value="data_informada">informada</option>
            </select>
          </div>
          <div className="flex flex-col justify-between lg:col-span-2">
            <div className="flex gap-1.5">
              <button
                onClick={() => setChannel('email')}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${
                  channel === 'email' ? 'bg-navy-900 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                <Mail className="mr-1 inline h-3.5 w-3.5" /> E-mail
              </button>
              <button
                onClick={() => setChannel('whatsapp')}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${
                  channel === 'whatsapp' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                <MessageSquare className="mr-1 inline h-3.5 w-3.5" /> Zap
              </button>
            </div>
            <button
              onClick={() => handleGenerateRhResponse()}
              disabled={loadingRh}
              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-medi-600 px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-medi-700 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {loadingRh ? 'Auditando...' : 'Auditar & Responder'}
            </button>
          </div>
        </div>

        {rhResult && (
          <div className="mt-5 space-y-4">
            {/* Resumo numérico exato do Diff */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="text-[11px] font-semibold uppercase text-slate-500">Corte ({rhResult.diff.date_a.slice(0, 10)})</div>
                <div className="mt-1 text-2xl font-extrabold text-navy-900">{rhResult.diff.count_a}</div>
                <div className="mt-0.5 text-[11px] text-slate-600">
                  {Object.entries(rhResult.diff.count_a_by_plan)
                    .map(([k, v]) => `${k}: ${v}`)
                    .join(' · ')}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="text-[11px] font-semibold uppercase text-slate-500">Base RH ({rhResult.diff.date_b.slice(0, 10)})</div>
                <div className="mt-1 text-2xl font-extrabold text-navy-900">{rhResult.diff.count_b}</div>
                <div className="mt-0.5 text-[11px] text-slate-600">
                  {Object.entries(rhResult.diff.count_b_by_plan)
                    .map(([k, v]) => `${k}: ${v}`)
                    .join(' · ')}
                </div>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5">
                <div className="text-[11px] font-semibold uppercase text-amber-800">Saídas ≤ Corte ({rhResult.diff.date_a.slice(0, 10)})</div>
                <div className="mt-1 text-2xl font-extrabold text-amber-900">
                  {rhResult.diff.exits_before_or_on_date_a}{' '}
                  <span className="text-sm font-semibold">({formatBRL(rhResult.diff.monetary_impact_before_cutoff)})</span>
                </div>
                <div className="mt-0.5 text-[11px] text-amber-800">Elegíveis a crédito transparente na próxima NF</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="text-[11px] font-semibold uppercase text-slate-500">Saídas Após Corte</div>
                <div className="mt-1 text-2xl font-extrabold text-slate-800">
                  {rhResult.diff.exits_after_date_a}{' '}
                  <span className="text-sm font-semibold">({formatBRL(rhResult.diff.monetary_impact_after_cutoff)})</span>
                </div>
                <div className="mt-0.5 text-[11px] text-slate-600">Desligamentos ocorridos depois da data de corte</div>
              </div>
            </div>

            {/* Rascunho de Resposta Pronta + Orientação de CS */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="rounded-xl border border-medi-500/30 bg-medi-50/40 p-4 lg:col-span-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-navy-900">Mensagem Pronta para Envio ao RH</span>
                    <span className="ml-2 rounded bg-white px-2 py-0.5 font-mono text-[10px] text-slate-500 ring-1 ring-slate-200">
                      motor: {rhResult.generated_by}
                    </span>
                  </div>
                  <div className="no-print flex gap-2">
                    <button
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-navy-900 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? 'Copiado!' : 'Copiar'}
                    </button>
                    <a
                      href={api.exportDiffCsvUrl(cliente, dateA, clockA, dateB, clockB)}
                      className="inline-flex items-center gap-1 rounded-lg bg-navy-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-navy-800"
                    >
                      <Download className="h-3.5 w-3.5" /> Extrato CSV ({rhResult.diff.people.length})
                    </a>
                  </div>
                </div>
                {channel === 'email' && (
                  <div className="mt-2 text-xs text-slate-600">
                    <strong>Assunto:</strong> {rhResult.subject}
                  </div>
                )}
                <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-white p-3.5 font-sans text-xs leading-relaxed text-slate-800 ring-1 ring-slate-200">
                  {rhResult.draft_message}
                </pre>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 lg:col-span-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wide text-navy-900">
                    Nota Interna de Customer Success
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-700">{rhResult.internal_cs_guidance}</p>
                  <div className="mt-3 rounded-lg bg-white p-3 text-xs text-slate-600 ring-1 ring-slate-200">
                    <strong className="text-navy-900">Cláusula citada:</strong> {rhResult.clause_cited}
                    <div className="mt-1">
                      <strong>Zero alucinação:</strong> 100% dos números da mensagem vêm do comparador determinístico de conjuntos em `base.sqlite`.
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Tabela nominal auditável das movimentações */}
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <div className="flex items-center justify-between bg-slate-50 px-4 py-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-navy-900">
                  <FileSpreadsheet className="h-4 w-4 text-medi-600" />
                  Extrato Nominal Auditável ({rhResult.diff.people.length} movimentações exatas)
                </span>
                <span className="text-xs font-semibold text-slate-600">
                  Impacto total: {formatBRL(rhResult.diff.monetary_impact_total)}
                </span>
              </div>
              <div className="max-h-72 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-white text-[11px] uppercase text-slate-500 shadow-sm">
                    <tr>
                      <th className="px-4 py-2">Beneficiário (ID)</th>
                      <th className="px-4 py-2">Vínculo</th>
                      <th className="px-4 py-2">Plano</th>
                      <th className="px-4 py-2">Movimento</th>
                      <th className="px-4 py-2">Data Informada</th>
                      <th className="px-4 py-2">Processado em</th>
                      <th className="px-4 py-2">≤ Corte?</th>
                      <th className="px-4 py-2 text-right">Valor Unit.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {rhResult.diff.people.slice(0, 60).map((p) => (
                      <tr key={`${p.pessoa_id}-${p.data_processamento}`} className="hover:bg-slate-50">
                        <td className="px-4 py-2 font-mono font-semibold text-navy-900">{p.pessoa_id}</td>
                        <td className="px-4 py-2 capitalize text-slate-600">{p.tipo}</td>
                        <td className="px-4 py-2 font-medium text-slate-800">{p.plano}</td>
                        <td className="px-4 py-2">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                              p.direction === 'saiu'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {p.direction}
                          </span>
                        </td>
                        <td className="px-4 py-2 font-mono text-slate-700">{p.data_informada}</td>
                        <td className="px-4 py-2 font-mono text-slate-500">{p.data_processamento}</td>
                        <td className="px-4 py-2">
                          {p.occurred_before_cutoff ? (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                              SIM (crédito)
                            </span>
                          ) : (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                              Após corte
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2 text-right font-semibold text-slate-800">
                          {formatBRL(p.unit_price)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* O Vídeo do Mês + Memória de Cálculo */}
      {calc && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Gráfico diário ("O Vídeo") */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-navy-900">
                  &ldquo;O Vídeo do Mês&rdquo; — Evolução Diária ({cliente} · {competencia})
                </h3>
                <p className="text-xs text-slate-500">
                  {loadingCalc
                    ? 'Recalculando...'
                    : `Relógio: ${calc.clock_used} · Faturável pelo contrato: ${formatInt(calc.billable_quantity)} ${calc.billing_unit} (${formatBRL(calc.total_amount)})`}
                </p>
              </div>
              {calc.peak_date && (
                <span className="rounded-lg bg-medi-50 px-2.5 py-1 text-xs font-bold text-medi-700">
                  Pico: {calc.peak_date} ({formatInt(calc.billable_quantity)})
                </span>
              )}
            </div>

            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={calc.daily_series} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="vidasGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0D9488" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#0D9488" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(v: string) => v.slice(8, 10)}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                  />
                  <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip
                    formatter={(val: number, name: string) => [formatInt(val), name]}
                    labelFormatter={(lbl: string) => `Dia ${lbl}`}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area
                    type="monotone"
                    dataKey="active_vidas"
                    name="Vidas Únicas Ativas"
                    stroke="#0D9488"
                    strokeWidth={2.5}
                    fill="url(#vidasGrad)"
                  />
                  {calc.billing_unit === 'titulares' && (
                    <Area
                      type="monotone"
                      dataKey="active_titulares"
                      name="Titulares (Base Cobrada)"
                      stroke="#0B2545"
                      strokeWidth={2.5}
                      fill="none"
                    />
                  )}
                  {calc.daily_series.some((d) => d.active_vinculos > d.active_vidas) && (
                    <Area
                      type="monotone"
                      dataKey="active_vinculos"
                      name="Vínculos Brutos (Sem Deduplicar)"
                      stroke="#E11D48"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      fill="none"
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Memória de Cálculo & Prévia de NF */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
            <div>
              <h3 className="text-base font-bold text-navy-900">Memória de Cálculo Auditável</h3>
              <p className="text-xs text-slate-500">
                Trilha determinística executada passo a passo conforme {calc.clause_ref}.
              </p>
            </div>

            <ol className="space-y-2.5">
              {calc.formula_trace.map((st) => (
                <li key={st.step} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-navy-900">
                      {st.step}. {st.label}
                    </span>
                    <span className="rounded bg-white px-2 py-0.5 font-mono text-xs font-bold text-medi-700 ring-1 ring-slate-200">
                      {st.value}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{st.detail}</p>
                </li>
              ))}
            </ol>

            <div className="border-t border-slate-100 pt-3">
              <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Itens de Nota Fiscal Gerados pelo Motor
              </div>
              <div className="mt-2 space-y-2">
                {calc.invoices.map((inv, i) => (
                  <div
                    key={`${inv.cnpj_tomador}-${inv.item}-${i}`}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-navy-900">{inv.tomador}</div>
                      <div className="text-[11px] text-slate-500">
                        {inv.item} · {formatInt(inv.quantidade)} × {formatBRL(inv.valor_unitario)}
                      </div>
                      {inv.observacao && <div className="text-[10px] text-slate-400">{inv.observacao}</div>}
                    </div>
                    <div className="text-right font-bold text-navy-900">{formatBRL(inv.valor_item)}</div>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-bold text-white">
                <span>Total Auditado ({competencia})</span>
                <span>{formatBRL(calc.total_amount)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
