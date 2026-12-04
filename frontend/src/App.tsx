import React, { useEffect, useState } from 'react';
import {
  Activity,
  Calculator,
  FileSearch,
  HeartPulse,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { api } from './api';
import type { ContractRuleSpec, CsDashboardResponse } from './types';
import { CsDashboardPage } from './pages/CsDashboardPage';
import { ClientDossierPage } from './pages/ClientDossierPage';
import { ClosingAuditPage } from './pages/ClosingAuditPage';
import { CommercialSimulatorPage } from './pages/CommercialSimulatorPage';
import { ContractLabPage } from './pages/ContractLabPage';

type TabId = 'cs' | 'dossier' | 'closing' | 'simulator' | 'contracts';

export function App() {
  const [tab, setTab] = useState<TabId>('cs');
  const [dashboard, setDashboard] = useState<CsDashboardResponse | null>(null);
  const [contracts, setContracts] = useState<ContractRuleSpec[]>([]);
  const [llmProvider, setLlmProvider] = useState<string>('offline_deterministic');
  const [selectedClient, setSelectedClient] = useState<string>('Aurora Logística');
  const [autoRh, setAutoRh] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.health(), api.csDashboard(), api.listContracts()])
      .then(([h, d, c]) => {
        setLlmProvider(h.llm_provider);
        setDashboard(d);
        setContracts(c);
      })
      .catch((err) => setError(`Não foi possível conectar à API do MediClose: ${String(err)}`));
  }, []);

  const openClientDossier = (cliente: string, openRh = false) => {
    setSelectedClient(cliente);
    setAutoRh(openRh);
    setTab('dossier');
  };

  const navItems: Array<{ id: TabId; label: string; subtitle: string; icon: React.ReactNode }> = [
    {
      id: 'cs',
      label: 'Painel de CS',
      subtitle: 'Health Score & Alertas',
      icon: <HeartPulse className="h-4 w-4" />,
    },
    {
      id: 'dossier',
      label: 'Responder ao RH',
      subtitle: 'Dossiê & Vídeo Diário',
      icon: <Activity className="h-4 w-4" />,
    },
    {
      id: 'simulator',
      label: 'Simulador Cliff',
      subtitle: 'Retenção Delta',
      icon: <TrendingUp className="h-4 w-4" />,
    },
    {
      id: 'closing',
      label: 'Fechamento & Auditoria',
      subtitle: 'Foto vs Motor',
      icon: <Calculator className="h-4 w-4" />,
    },
    {
      id: 'contracts',
      label: 'Contratos PDF',
      subtitle: 'Onboarding Comercial',
      icon: <FileSearch className="h-4 w-4" />,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navigation Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-medi-500 shadow-sm">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-navy-900">MediClose</h1>
                <span className="rounded-full bg-medi-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-medi-700 ring-1 ring-medi-500/30">
                  Case Medipreço
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Motor Determinístico de Fechamento &amp; Customer Success
              </p>
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setAutoRh(false);
                  setTab(item.id);
                }}
                className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  tab === item.id
                    ? 'bg-navy-900 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="hidden items-center gap-2 xl:flex">
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-[11px] text-slate-600">
              IA: {llmProvider}
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {error && (
          <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
            <strong>Erro de conexão:</strong> {error}. Verifique se o backend FastAPI está rodando na porta 8000.
          </div>
        )}

        {!dashboard && !error && (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500 shadow-sm">
            Carregando motor determinístico e auditoria da carteira Medipreço...
          </div>
        )}

        {dashboard && tab === 'cs' && (
          <CsDashboardPage
            data={dashboard}
            onOpenClientDossier={openClientDossier}
            onOpenCommercialSimulator={() => setTab('simulator')}
            onOpenClosingAudit={() => setTab('closing')}
          />
        )}

        {contracts.length > 0 && tab === 'dossier' && (
          <ClientDossierPage
            contracts={contracts}
            initialClient={selectedClient}
            autoRunRhResponder={autoRh}
          />
        )}

        {tab === 'simulator' && <CommercialSimulatorPage />}

        {tab === 'closing' && (
          <ClosingAuditPage onOpenClient={(cli) => openClientDossier(cli, false)} />
        )}

        {tab === 'contracts' && <ContractLabPage />}
      </main>
    </div>
  );
}

export default App;
