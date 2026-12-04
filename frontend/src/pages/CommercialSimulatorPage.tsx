import React, { useEffect, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertOctagon, CheckCircle2, Sliders, TrendingUp } from 'lucide-react';
import { api, formatBRL, formatInt } from '../api';
import type { CommercialSimulationResponse, ProgressiveTierInput } from '../types';

const DEFAULT_TIERS: ProgressiveTierInput[] = [
  { up_to: 3000, unit_price: 9.8 },
  { up_to: 5000, unit_price: 9.0 },
  { up_to: 10000, unit_price: 8.5 },
  { up_to: null, unit_price: 8.0 },
];

export const CommercialSimulatorPage: React.FC = () => {
  const [simulatedLives, setSimulatedLives] = useState(5000);
  const [tiers, setTiers] = useState<ProgressiveTierInput[]>(DEFAULT_TIERS);
  const [sim, setSim] = useState<CommercialSimulationResponse | null>(null);

  useEffect(() => {
    let alive = true;
    api
      .simulateCommercialTiers({
        cliente: 'Delta Benefícios',
        simulated_lives: simulatedLives,
        progressive_tiers: tiers,
      })
      .then((res) => {
        if (alive) setSim(res);
      });
    return () => {
      alive = false;
    };
  }, [simulatedLives, tiers]);

  const updateTierPrice = (idx: number, val: string) => {
    const num = parseFloat(val);
    if (Number.isNaN(num) || num < 0) return;
    setTiers((prev) => prev.map((t, i) => (i === idx ? { ...t, unit_price: num } : t)));
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho explicando o risco real da Delta */}
      <div className="rounded-2xl border border-rose-200 bg-gradient-to-r from-rose-50 via-white to-amber-50 p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-800">
              <AlertOctagon className="h-3.5 w-3.5" /> Risco Crítico de Churn na Maior Conta (63% da Receita)
            </div>
            <h2 className="mt-2 text-2xl font-bold text-navy-900">
              Simulador Comercial de Retenção — Efeito <em>Cliff</em> vs. Tabela Progressiva
            </h2>
            <p className="mt-1 max-w-3xl text-sm text-slate-700">
              A <strong>Delta Benefícios</strong> encerrou Out/26 com <strong>5.048 vidas ativas</strong> (a apenas{' '}
              <strong>48 vidas</strong> da fronteira de 5.000). No contrato atual (faixa cheia), cair de{' '}
              <strong>5.001 para 5.000 vidas</strong> faz a fatura <strong>subir R$ 4.991,00/mês</strong> — pagando mais por ter menos vidas!
            </p>
          </div>
          {sim && (
            <div className="shrink-0 rounded-2xl border border-rose-200 bg-white px-5 py-4 text-center shadow-sm">
              <div className="text-[11px] font-bold uppercase text-rose-600">Salto Absurdo por 1 Vida</div>
              <div className="mt-1 text-2xl font-extrabold text-rose-700">+{formatBRL(sim.cliff_jump_amount)}</div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                5.001 vidas ({formatBRL(sim.cliff_at_5001_total)}) → 5.000 vidas ({formatBRL(sim.cliff_at_5000_total)})
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Controles Interativos: Slider + Faixas Editáveis */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-1.5 text-sm font-bold text-navy-900">
                <Sliders className="h-4 w-4 text-medi-600" />
                Volume Simulado de Vidas Ativas
              </label>
              <span className="rounded-lg bg-navy-900 px-3 py-1 font-mono text-sm font-bold text-white">
                {formatInt(simulatedLives)} vidas
              </span>
            </div>
            <input
              type="range"
              min={4000}
              max={10500}
              step={1}
              value={simulatedLives}
              onChange={(e) => setSimulatedLives(Number(e.target.value))}
              className="mt-3 w-full accent-medi-600"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[
                { label: '4.950 (Caiu no Cliff!)', val: 4950 },
                { label: '5.000 (Topo do Degrau)', val: 5000 },
                { label: '5.001 (1 vida acima)', val: 5001 },
                { label: '5.048 (Real Out/26)', val: 5048 },
                { label: '6.500 (Expansão)', val: 6500 },
              ].map((p) => (
                <button
                  key={p.val}
                  onClick={() => setSimulatedLives(p.val)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    simulatedLives === p.val
                      ? 'bg-medi-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Proposta de Tabela Progressiva (Editável para Negociação)
            </h4>
            <div className="mt-2.5 space-y-2">
              {tiers.map((t, idx) => {
                const start = idx === 0 ? 1 : (tiers[idx - 1].up_to || 0) + 1;
                const end = t.up_to ? formatInt(t.up_to) : '∞';
                return (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2"
                  >
                    <span className="text-xs font-semibold text-slate-700">
                      Fatia {idx + 1}: {formatInt(start)} a {end} vidas
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-slate-500">R$</span>
                      <input
                        type="number"
                        step="0.10"
                        value={t.unit_price}
                        onChange={(e) => updateTierPrice(idx, e.target.value)}
                        className="w-20 rounded-lg border border-slate-300 bg-white px-2 py-1 text-right font-mono text-xs font-bold text-navy-900"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {sim && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="text-xs font-bold text-navy-900">Decomposição por Fatia ({formatInt(simulatedLives)} vidas)</div>
              <div className="mt-2 space-y-1.5 text-xs">
                {sim.progressive_breakdown.map((b) => (
                  <div key={b.faixa} className="flex justify-between text-slate-700">
                    <span>
                      Faixa {b.faixa}: <strong>{formatInt(b.vidas)}</strong> × {formatBRL(b.valor_unitario)}
                    </span>
                    <span className="font-semibold text-navy-900">{formatBRL(b.subtotal)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Gráfico Comparativo + Cards de Resultado */}
        <div className="space-y-5 lg:col-span-7">
          {sim && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-rose-200 bg-white p-4 shadow-sm">
                <div className="text-[11px] font-bold uppercase text-rose-600">Contrato Atual (Cliff)</div>
                <div className="mt-1 text-2xl font-extrabold text-navy-900">{formatBRL(sim.current_cliff_total)}</div>
                <div className="mt-0.5 text-xs text-slate-500">
                  Preço efetivo: <strong>{formatBRL(sim.current_cliff_effective_unit)}/vida</strong>
                </div>
              </div>
              <div className="rounded-2xl border border-medi-500 bg-medi-50/50 p-4 shadow-sm">
                <div className="text-[11px] font-bold uppercase text-medi-700">Proposta Progressiva</div>
                <div className="mt-1 text-2xl font-extrabold text-medi-700">
                  {formatBRL(sim.proposed_progressive_total)}
                </div>
                <div className="mt-0.5 text-xs text-slate-600">
                  Preço efetivo: <strong>{formatBRL(sim.proposed_progressive_effective_unit)}/vida</strong> (sem degrau!)
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="text-[11px] font-bold uppercase text-slate-500">Delta Mensal (Proposta vs Atual)</div>
                <div
                  className={`mt-1 text-2xl font-extrabold ${
                    sim.monthly_delta_for_client <= 0 ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {sim.monthly_delta_for_client > 0 ? '+' : ''}
                  {formatBRL(sim.monthly_delta_for_client)}
                </div>
                <div className="mt-0.5 text-xs text-slate-500">
                  {sim.monthly_delta_for_client <= 0
                    ? 'Economia direta p/ cliente + blindagem de churn'
                    : 'Previsibilidade + proteção contra salto de +R$ 4.991'}
                </div>
              </div>
            </div>
          )}

          {sim && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-navy-900">
                    Curva de Faturamento Mensal: O Degrau de 5.000 Vidas
                  </h3>
                  <p className="text-xs text-slate-500">
                    Observe o salto vertical da linha vermelha em 5.000 vidas vs. a transição suave da tabela progressiva.
                  </p>
                </div>
                <TrendingUp className="h-5 w-5 text-medi-600" />
              </div>

              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={sim.curve} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis
                      dataKey="lives"
                      type="number"
                      domain={[4000, 10500]}
                      tickFormatter={(v: number) => `${(v / 1000).toFixed(1)}k`}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                    />
                    <YAxis
                      tickFormatter={(v: number) => `R$ ${(v / 1000).toFixed(0)}k`}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                    />
                    <Tooltip
                      formatter={(val: number, name: string) => [formatBRL(val), name]}
                      labelFormatter={(v: number) => `${formatInt(v)} vidas`}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <ReferenceLine
                      x={simulatedLives}
                      stroke="#0B2545"
                      strokeDasharray="3 3"
                      label={{ value: `${formatInt(simulatedLives)}`, position: 'top', fontSize: 11, fill: '#0B2545' }}
                    />
                    <Line
                      type="linear"
                      dataKey="cliff_total"
                      name="Atual (Faixa Cheia / Cliff)"
                      stroke="#E11D48"
                      strokeWidth={2.5}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="progressive_total"
                      name="Proposta Progressiva (Por Fatias)"
                      stroke="#0D9488"
                      strokeWidth={3}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {sim && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h4 className="text-sm font-bold text-navy-900">
                Argumentário Pronto para Reunião de CS + Comercial com a Delta
              </h4>
              <ul className="mt-3 space-y-2">
                {sim.cs_talking_points.map((tp, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-slate-700">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-medi-600" />
                    <span>{tp}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
