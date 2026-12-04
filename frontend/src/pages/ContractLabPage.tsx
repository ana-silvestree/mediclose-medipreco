import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckSquare, FileText, Upload } from 'lucide-react';
import { api } from '../api';
import type { ContractExtractionResponse, ContractPdfMeta } from '../types';

export const ContractLabPage: React.FC = () => {
  const [pdfs, setPdfs] = useState<ContractPdfMeta[]>([]);
  const [selectedFile, setSelectedFile] = useState<string>('');
  const [result, setResult] = useState<ContractExtractionResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.listContractPdfs().then((list) => {
      setPdfs(list);
      if (list.length > 0) {
        handleExtractKit(list[0].filename);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleExtractKit = async (filename: string) => {
    setSelectedFile(filename);
    setLoading(true);
    setError(null);
    setCheckedItems({});
    try {
      const res = await api.extractKitContract(filename, true);
      setResult(res);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file.name);
    setLoading(true);
    setError(null);
    setCheckedItems({});
    try {
      const res = await api.extractUploadedContract(file, true);
      setResult(res);
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-bold text-navy-900">
              Onboarding de Contrato PDF → Ficha de Parâmetros do Motor
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Conecta Comercial → CS → Financeiro: lê a cláusula de remuneração do PDF assinado, gera o JSON estruturado do motor determinístico e aponta ambiguidades antes da 1ª cobrança.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-navy-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-navy-800">
            <Upload className="h-4 w-4" />
            Testar Upload de PDF
            <input type="file" accept=".pdf" onChange={handleUpload} className="hidden" />
          </label>
        </div>

        {/* Botões dos 6 PDFs reais do kit */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {pdfs.map((p) => (
            <button
              key={p.filename}
              onClick={() => handleExtractKit(p.filename)}
              className={`flex items-center justify-between rounded-xl border p-3 text-left transition ${
                selectedFile === p.filename
                  ? 'border-medi-600 bg-medi-50 shadow-sm'
                  : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <FileText className="h-4 w-4 text-medi-600" />
                <div>
                  <div className="text-xs font-bold text-navy-900">{p.cliente}</div>
                  <div className="font-mono text-[10px] text-slate-500">
                    {p.contract_id} · {p.filename}
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-semibold text-medi-700">Extrair →</span>
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">{error}</div>
      )}

      {loading && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Extraindo texto do PDF e validando parâmetros contratuais...
        </div>
      )}

      {result && !loading && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Coluna Esquerda: Cláusula do PDF + Ambiguidades */}
          <div className="space-y-5 lg:col-span-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-navy-900">
                  Cláusula de Remuneração Extraída ({result.filename})
                </h3>
                <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-600">
                  {result.generated_by}
                </span>
              </div>
              <pre className="mt-3 max-h-64 overflow-y-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-4 font-sans text-xs leading-relaxed text-slate-700 ring-1 ring-slate-200">
                {result.remuneration_clause_text}
              </pre>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-5 shadow-sm">
              <div className="flex items-center gap-2 text-sm font-bold text-amber-900">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                Ambiguidades Jurídicas / Operacionais Detectadas ({result.detected_ambiguities.length})
              </div>
              <div className="mt-3 space-y-3">
                {result.detected_ambiguities.map((amb) => (
                  <div key={amb.code} className="rounded-xl bg-white p-3.5 text-xs shadow-sm ring-1 ring-amber-200/70">
                    <div className="font-bold text-navy-900">{amb.title}</div>
                    <p className="mt-1 text-slate-600">{amb.description}</p>
                    <div className="mt-2 rounded-lg bg-medi-50 p-2 text-[11px] text-medi-800">
                      <strong>Política recomendada:</strong> {amb.recommended_policy}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Coluna Direita: Ficha Estruturada JSON + Checklist Human-in-the-Loop */}
          <div className="space-y-5 lg:col-span-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-sm font-bold text-navy-900">
                Ficha de Parâmetros Gerada (`ContractRuleSpec` — Lego de 6 Dimensões)
              </h3>
              <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-lg bg-slate-50 p-2.5 ring-1 ring-slate-200">
                  <div className="text-[10px] uppercase text-slate-500">1. Unidade</div>
                  <div className="font-mono font-bold text-navy-900">{result.extracted_rule.billing_unit}</div>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5 ring-1 ring-slate-200">
                  <div className="text-[10px] uppercase text-slate-500">2. Método de Contagem</div>
                  <div className="font-mono font-bold text-medi-700">{result.extracted_rule.counting_method}</div>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5 ring-1 ring-slate-200">
                  <div className="text-[10px] uppercase text-slate-500">3. Precificação</div>
                  <div className="font-mono font-bold text-navy-900">{result.extracted_rule.pricing_model}</div>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5 ring-1 ring-slate-200">
                  <div className="text-[10px] uppercase text-slate-500">4. Pagamento</div>
                  <div className="font-mono font-bold text-navy-900">{result.extracted_rule.payment_timing}</div>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5 ring-1 ring-slate-200">
                  <div className="text-[10px] uppercase text-slate-500">5. Emissão / Split NF</div>
                  <div className="font-mono font-bold text-navy-900">{result.extracted_rule.invoice_splitting}</div>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5 ring-1 ring-slate-200">
                  <div className="text-[10px] uppercase text-slate-500">6. Mínimo / SLA / Corte</div>
                  <div className="font-mono font-bold text-navy-900">
                    mín:{result.extracted_rule.minimum_lives ?? '—'} · SLA:{result.extracted_rule.sla_business_days ?? '—'}du · d{result.extracted_rule.cutoff_day}
                  </div>
                </div>
              </div>

              <details className="mt-3">
                <summary className="cursor-pointer text-xs font-semibold text-medi-700">
                  Ver JSON completo da regra declarativa
                </summary>
                <pre className="mt-2 max-h-56 overflow-auto rounded-xl bg-navy-900 p-3.5 font-mono text-[11px] text-teal-100">
                  {JSON.stringify(result.extracted_rule, null, 2)}
                </pre>
              </details>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
                <CheckSquare className="h-4 w-4 text-medi-600" />
                Checklist de Validação Humana (Antes de Ativar a Cobrança)
              </div>
              <div className="mt-3 space-y-2">
                {result.human_review_checklist.map((item, idx) => (
                  <label
                    key={idx}
                    className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs hover:bg-slate-100"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(checkedItems[idx])}
                      onChange={(e) => setCheckedItems({ ...checkedItems, [idx]: e.target.checked })}
                      className="mt-0.5 h-4 w-4 accent-medi-600"
                    />
                    <span className={checkedItems[idx] ? 'text-slate-400 line-through' : 'text-slate-700'}>
                      {item}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
