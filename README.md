# MediClose — Motor Determinístico de Fechamento Auditável & Customer Success

> **Case AI Builder · Medipreço (*"O fechamento do mês"*)**  
> Solução ponta a ponta — **do contrato assinado até a nota paga** — desenhada sob a perspectiva principal de **Customer Success** conectada a Financeiro, Comercial, RH do cliente e resultado financeiro.

![Python](https://img.shields.io/badge/Python-3.12-0B2545?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-REST%20API-0D9488?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-TypeScript%20%2B%20Vite-13315C?logo=react&logoColor=white)
![Tests](https://img.shields.io/badge/Pytest-16%2F16%20Passing-16A34A)
![Offline Ready](https://img.shields.io/badge/Modo%20Offline-100%25%20Funcional-0F766E)

---

## 1. Descrição do Projeto

O **MediClose** é uma plataforma web completa construída sobre os dados reais do kit do case (`data/base.sqlite` e os 6 contratos em PDF em `data/contratos/`) que substitui o fechamento mensal baseado em **"foto da base + planilhas manuais"** por um **Motor Determinístico Modular sobre o "Vídeo" Completo de Eventos**, acoplado a um **Painel de Saúde de Customer Success**, ao fluxo **"Responder ao RH em 1 Clique"** e ao **Simulador Comercial *Cliff* vs. Tabela Progressiva**.

### Documentação dos 3 Entregáveis do Case Medipreço
1. **A Proposta Executiva (Do Contrato Assinado até a Nota Paga):** [`docs/proposta-executiva.md`](docs/proposta-executiva.md)
2. **O Que Foi Construído & Como Rodar:** este [`README.md`](README.md) + código executável em `backend/` e `frontend/`
3. **Como a IA Foi Usada (No Processo e na Solução):** [`docs/uso-de-ia.md`](docs/uso-de-ia.md)
4. **Validação Técnica, Avaliação de IA e ROI/Payback:** [`docs/validacao-ia-e-roi.md`](docs/validacao-ia-e-roi.md)
5. **Apresentação, Roteiro de Demo e Q&A para a Banca:** [`docs/apresentacao-banca.md`](docs/apresentacao-banca.md)

---

## 2. Problema Resolvido

Na auditoria forense dos **13.085 eventos**, **28 linhas de `notas_emitidas`** e **6 contratos em PDF** do kit (Ago–Out/2026 + Nov pré-pago), **100% dos 6 clientes (6/6)** apresentaram divergência operacional, contratual ou financeira no modelo atual de "foto + planilha":

| Cliente | Modelo Contratual | Divergência / Risco Comprovado em `base.sqlite` |
|---|---|---|
| **Aurora Logística** | Multi-plano (`Base` R$ 7,50 / `Plus` R$ 12,00), corte dia 26 | Explica exatamente a fala do RH (**737 cobradas vs. 718 baixadas em 31/10**): **19 saídas** entraram na carga semanal de `27/10` (`16` já desligadas até `26/10` = **R$ 160,50** + `3` em `27/10` = **R$ 22,50**). Além disso, sofreu retração de **-20,6%** (137 saídas entre 16–20/10) no mesmo mês de 44 upgrades Base → Plus. |
| **Bravo Tecnologia** | Pré-pago por **titular** (R$ 15) + compensação na NF seguinte | **Erro humano silencioso na `NF-01187` (Set/26):** a planilha contou **499 vidas** (incluindo 167 dependentes gratuitos) em vez de **332 titulares** = **+R$ 2.505,00 cobrados indevidamente**. Além disso, nenhuma nota aplicou a Cláusula 4.4 (compensação), gerando perda de receita sobre o crescimento de `+10,9%`. |
| **Delta Benefícios** | Parceira (63% da receita), tabela escalonada, **≥1 dia ativo no mês** | A foto do dia 25/26 caiu abaixo de 5.000 em Set/Out (`4.941` e `4.892`), subindo o preço para R$ 10/vida (**R$ 2.714 a R$ 4.883 cobrados a mais**); pela Cláusula 7.2, sempre ficou > 5.000 (`5.280 / 5.106 / 5.048` → R$ 9). Em `07/10`, carga errada de **600 vidas** foi revertida pelo suporte em `09/10` (**R$ 5.400** de risco). E a conta está a apenas **48 vidas** do *cliff* de 5.000 (+R$ 4.991/mês por 1 vida a menos!). |
| **Estrela Indústria** | Matriz + Filial em 1 NF, mínimo **500 vidas**, SLA 5 dias úteis | Descumpre o SLA em **76,7%** dos eventos (135/176). Em `05/11`, enviou **43 saídas retroativas de Out**, derrubando a posição real de `26/10` de `510` para **478 vidas** (acionando o mínimo garantido de `500` = R$ 4.750 vs. R$ 4.845 faturados). |
| **Faro Serviços** | **Pró-rata dia** (R$ 11/vida/mês), `portal_rh` (lag 0 dia) | O financeiro ignora o pró-rata dia e cobra foto inteira do dia 25/26, descumprindo a Cláusula 4.2 apesar da base atualizada em tempo real. |
| **Grupo Cedro** | **Pico máximo do mês** (R$ 8/vida) + rateio proporcional em 3 NFs | A foto do dia 26 deixou **R$ 368,00** na mesa (*revenue leakage*). Em `13/10`, **126 transferências** entre `Lojas Sul` e `Distribuição` chegaram com **5 dias de defasagem** (`14/10` vs. `19/10`), criando armadilha de **+113 vidas duplicadas (R$ 904)** sem deduplicação multi-CNPJ. |

---

## 3. Proposta de Valor

- **Para Customer Success:** transforma o fechamento de fonte de atrito em vantagem competitiva — Health Score objetivo da carteira, alertas precoces de churn/expansão e explicação nominal de qualquer fatura em segundos.
- **Para o RH do Cliente:** fim das "caixas-pretas" — recebe extrato auditável com gráfico diário, lista nominal de entradas/saídas e cláusula aplicada antes de travar o pagamento.
- **Para o Financeiro:** fecha a carteira em segundos com precisão `Decimal`, guardiões anti-erro (bloqueando cobranças como `NF-01187`), isolamento de estornos e rateio sem erro de centavos.
- **Para o Comercial:** liberdade para vender modelos variados usando um **Catálogo Modular de 6 Dimensões ("Lego Contratual")** com leitura assistida de PDFs e alerta prévio de cláusulas perigosas (como o efeito *cliff*).

---

## 4. Funcionalidades do MVP

1. **Painel de Customer Success & Billing Health Score (`Painel de CS`):** score determinístico `0–100` (decomposição em 4 sub-scores), receita em alerta crítico, cobranças a maior interceptadas e feed de alertas filtráveis por pilar (`Retenção`, `Atendimento`, `Onboarding`, `Expansão`).
2. **Responder ao RH em 1 Clique & Dossiê do Cliente (`Responder ao RH`):**
   - Gráfico **"O Vídeo do Mês"** (evolução diária de vidas, titulares e vínculos brutos).
   - Comparador determinístico entre quaisquer duas datas/relógios com presets reais (ex.: **Aurora 737 vs. 718 → 19 saídas exatas**).
   - Rascunho pronto para **E-mail** ou **WhatsApp**, tabela nominal auditável, **Exportação CSV** (com proteção contra *formula injection*) e **Impressão PDF**.
   - Simulador ao vivo das ambiguidades contratuais (rateio do Grupo Cedro, true-up da Bravo, convenção pró-rata da Faro).
3. **Simulador Comercial *Cliff* vs. Tabela Progressiva (`Simulador Cliff`):** focado na retenção da **Delta Benefícios**, com slider interativo (`4.000` a `10.500` vidas), curva comparativa visual do degrau de **+R$ 4.991,00** em 5.000 vidas, fatias progressivas editáveis e argumentário pronto para CS + Comercial.
4. **Fechamento & Conciliação (`Fechamento & Auditoria`):** compara `notas_emitidas` contra o motor em `2026-08`, `2026-09`, `2026-10` e `2026-11`, com switches ao vivo para testar o impacto de cada trava (estornos, deduplicação multi-CNPJ, true-up, relógio temporal) e fórmula passo a passo.
5. **Onboarding de Contrato PDF (`Contratos PDF`):** lê os **6 PDFs reais do kit** (ou PDF via upload), extrai a cláusula de remuneração para `ContractRuleSpec` JSON, aponta ambiguidades jurídicas e gera checklist de validação humana.

---

## 5. Arquitetura

**Princípio central:** *100% determinístico no cálculo financeiro; IA apenas nas bordas de linguagem natural.*  
Nenhuma conta é feita por LLM (eliminando alucinação numérica). Não utilizamos RAG, banco vetorial ou MCP neste escopo por decisão arquitetural deliberada: para contratos de 2 páginas e apuração financeira exata, SQL + Motor Determinístico entrega precisão absoluta, latência de milissegundos e custo mínimo.

```mermaid
flowchart LR
    subgraph UI["Frontend (React + TypeScript + Vite)"]
        CS["Painel CS & Health"]
        RH["Responder ao RH + Vídeo"]
        SIM["Simulador Cliff"]
        FIN["Fechamento & Conciliação"]
        PDF["Onboarding PDF"]
    end

    subgraph API["Backend (Python 3.12 + FastAPI)"]
        LEDGER["EventLedger Bitemporal + Cache"]
        ENGINE["Motor Determinístico (Decimal + Hamilton)"]
        GUARD["Guardiões & CS Health Engine"]
        AI["Camada Fina de IA (PDF + Redação Grounded)"]
    end

    subgraph DATA["Dados (Somente Leitura no MVP)"]
        DB[("SQLite (MVP) / PostgreSQL (Prod)")]
        CONTRACTS[("data/contratos/*.pdf + contract_rules.json")]
    end

    LLM["Gemini / OpenAI (Opcional via .env)"]

    UI --> API
    LEDGER --> DB
    ENGINE --> LEDGER
    GUARD --> ENGINE
    AI --> ENGINE
    AI --> CONTRACTS
    AI -.->|"Opcional / Fallback Offline"| LLM
```

---

## 6. Tecnologias Utilizadas

| Camada | Tecnologia | Justificativa |
|---|---|---|
| **Backend & Motor** | Python 3.12 · FastAPI · Pydantic v2 · `Decimal` | Tipagem forte, aritmética financeira exata (`ROUND_HALF_UP`), alta legibilidade e OpenAPI automático (`/docs`). |
| **Banco de Dados** | SQLite (MVP via `base.sqlite` read-only) → PostgreSQL (Produção) | Zero fricção para rodar localmente a partir do kit da Medipreço; modelo relacional portável para PostgreSQL em produção. |
| **Frontend** | React 18 · TypeScript · Vite · Tailwind CSS · Recharts · Lucide | Interface responsiva, gráficos interativos do "vídeo diário" e da curva *cliff*, com build estático servido diretamente pelo FastAPI. |
| **Leitura de PDF & IA** | `pypdf` · `httpx` · Gemini 2.5 Flash / OpenAI GPT-4o-mini (opcional) | Extração nativa dos 6 contratos PDF e redação consultiva ancorada nos números do motor, com **modo 100% offline** sem chave de API. |
| **Testes** | `pytest` (16 testes automatizados) | Valida os 6 modelos contratuais, segurança básica, tratamento de erros, qualidade de IA e SLA de latência (`< 100 ms`). |

---

## 7. Estrutura de Pastas

```text
mediclose-medipreco/
├── README.md                          # Documentação principal e guia de execução
├── run.ps1                            # Inicializador 1-comando para Windows PowerShell
├── .env.example                       # Configuração opcional de provedor LLM
├── data/
│   ├── base.sqlite                    # Base original do kit (somente leitura)
│   ├── contract_rules.json            # Especificação declarativa dos 6 contratos
│   ├── LEIA-ME.md                     # Dicionário de dados do kit
│   └── contratos/                     # Os 6 contratos PDF originais do kit
├── docs/
│   ├── proposta-executiva.md          # Entregável 1: Proposta completa (4 áreas)
│   ├── uso-de-ia.md                   # Entregável 3: Uso da IA no processo e solução
│   ├── validacao-ia-e-roi.md          # Testes, avaliação da IA, custos e ROI/Payback
│   └── apresentacao-banca.md          # Slides, roteiro de demo e Q&A da banca
├── backend/
│   ├── requirements.txt
│   ├── pyproject.toml
│   ├── app/
│   │   ├── main.py                    # FastAPI + headers de segurança + static build
│   │   ├── config.py                  # Paths e configurações de ambiente
│   │   ├── schemas/models.py          # Contratos Pydantic v2
│   │   ├── core/
│   │   │   ├── ledger.py              # Vídeo bitemporal, diff de datas e estornos
│   │   │   ├── billing_engine.py      # Motor modular (6 regras + rateio Hamilton)
│   │   │   ├── guardrails.py          # Guardiões anti-erro pré-emissão
│   │   │   ├── reconciler.py          # Conciliação Foto Atual vs Motor
│   │   │   └── cs_health.py           # Health Score + Simulador Cliff vs Progressiva
│   │   ├── ai/
│   │   │   ├── llm_client.py          # Adaptador Gemini/OpenAI + fallback offline
│   │   │   ├── contract_extractor.py  # Extrator PDF -> ContractRuleSpec + ambiguidades
│   │   │   └── rh_responder.py        # Fluxo "Responder ao RH em 1 Clique"
│   │   └── api/routes.py              # Endpoints REST + exportação CSV segura
│   └── tests/
│       ├── test_billing_engine.py     # Testes dos 6 clientes e regras matemáticas
│       └── test_validation_and_ai.py  # Testes de erros, segurança, IA e latência
└── frontend/
    ├── package.json
    ├── vite.config.ts
    └── src/
        ├── App.tsx
        ├── api.ts
        ├── types.ts
        └── pages/
            ├── CsDashboardPage.tsx
            ├── ClientDossierPage.tsx
            ├── CommercialSimulatorPage.tsx
            ├── ClosingAuditPage.tsx
            └── ContractLabPage.tsx
```

---

## 8. Como Instalar

**Pré-requisitos:** Python 3.11+ e Node.js 20+ (para desenvolvimento/build do frontend).

```bash
# 1. Clonar o repositório
git clone https://github.com/ana-silvestree/mediclose-medipreco.git
cd mediclose-medipreco

# 2. Instalar dependências do backend
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# Linux / macOS:
# source .venv/bin/activate
pip install -r requirements.txt

# 3. Instalar e compilar o frontend (o FastAPI serve o build automaticamente!)
cd ../frontend
npm install
npm run build
```

---

## 9. Como Executar

### Opção A — Modo Rápido (1 comando no Windows)
```powershell
.\run.ps1
```
Abra no navegador: **`http://127.0.0.1:8000`** (documentação interativa da API em **`http://127.0.0.1:8000/docs`**).

### Opção B — Manual (Windows / Linux / macOS)
```bash
cd backend
# Com a .venv ativada:
uvicorn app.main:app --host 127.0.0.1 --port 8000
```
*(Para desenvolvimento com hot-reload do frontend, rode `npm run dev` em `frontend/` e acesse `http://localhost:5173` com proxy automático para a porta 8000.)*

---

## 10. Como Configurar as Integrações (Opcional)

O MediClose funciona **100% offline sem nenhuma chave de API** (modo `offline_deterministic`), executando todos os cálculos, alertas, extração dos 6 PDFs e redação de respostas com precisão total.

Caso queira ativar o refinamento de texto e sugestões de checklist via LLM:
1. Copie `.env.example` para `.env` na raiz do projeto.
2. Preencha **`GEMINI_API_KEY`** (padrão `gemini-2.5-flash`) **ou** **`OPENAI_API_KEY`** (`gpt-4o-mini`).
3. Reinicie o servidor — o badge no canto superior direito exibirá o provedor ativo. Nenhum dado pessoal identificável (PII) é enviado às APIs externas.

---

## 11. Como Utilizar (Roteiro Rápido de 3 Minutos)

1. **Painel de CS:** visualize o Health Score das 6 contas, os alertas filtráveis por pilar e os atalhos diretos para os 2 fluxos críticos.
2. **Responder ao RH:** clique em **"Caso Real: Aurora (737 vs 718)"** → **"Auditar & Responder"** → veja o detalhamento exato das 19 saídas (`16 ≤ 26/10 = R$ 160,50` + `3 em 27/10 = R$ 22,50`), copie a mensagem pronta ou baixe o **Extrato CSV**.
3. **Simulador Cliff:** arraste o slider entre `5.001` e `5.000` vidas para ver o salto de **+R$ 4.991,00** no contrato atual da Delta vs. a curva suave da tabela progressiva editável.
4. **Fechamento & Auditoria:** alterne entre `2026-09` (erro de R$ 2.505 na Bravo) e `2026-10`, desligue o filtro de estornos para ver a Delta saltar `+R$ 5.400` ou desligue a deduplicação multi-CNPJ sob `data_processamento` para ver o Grupo Cedro saltar `+R$ 904`.
5. **Contratos PDF:** clique em qualquer um dos 6 contratos reais do kit para ver a extração estruturada + ambiguidades + checklist humano.

---

## 12. Como Executar os Testes

```bash
cd backend
# Windows:
.\.venv\Scripts\python.exe -m pytest -v
# Linux / macOS:
# pytest -v
```
Resultado esperado: **`16 passed`** em ~2,5 segundos (cobrindo os 6 clientes, regras matemáticas, validações de erro, segurança básica, qualidade/ancoragem da IA e benchmark de latência `< 100 ms`).

---

## 13. Custos e Viabilidade Financeira

Resumo da modelagem completa detalhada em [`docs/validacao-ia-e-roi.md`](docs/validacao-ia-e-roi.md) *(1 USD ≈ R$ 5,50)*:

| Cenário de Produção | Custo Mensal Total (Infra + LLM) | Custo / Cliente / Mês | Custo / Interação IA |
|---|---:|---:|---:|
| **Baixa utilização** (30 clientes) | R$ 141,90 | R$ 4,73 | R$ 0,011 |
| **Média utilização** (200 clientes) | **R$ 462,00** | **R$ 2,31** | **R$ 0,009** |
| **Alta utilização** (1.000 clientes) | R$ 1.881,00 | R$ 1,88 | R$ 0,008 |

- **ROI Conservador Projetado (Ano 1 · 200 clientes · inclui CapEx de R$ 18.000 + OpEx de R$ 5.544):**
  - **Somente eficiência Financeiro + CS + leakage conservador (sem contar retenção):** **+117,1%** · Payback em **4,7 meses**.
  - **Incluindo retenção conservadora de apenas 1 conta média/ano (margem 50%):** **+206,3%** · Payback em **3,2 meses**.
  - **Ano 2+ recorrente (somente OpEx):** **+822,1%**.

---

## 14. Limitações Atuais

- **Sem integração real com ERP/emissor de NF-e:** gera os itens auditados prontos para faturamento, mas não transmite NF-e à prefeitura.
- **Sem dados de utilização em farmácia (sinistro):** recomenda checagem de uso no app antes de conceder créditos retroativos (Estrela/Aurora) ou isentar estornos (Delta).
- **PDFs escaneados como imagem:** exigem OCR prévio (ex.: Document AI) antes do parser nativo `pypdf`.
- **Autenticação multiusuário / RBAC:** fora do escopo do protótipo local; planejada para a produtização com perfis segregados (`Comercial`, `Financeiro`, `CS` e `RH do Cliente`).

---

## 15. Possibilidades Futuras (Roadmap Pós-MVP)

1. **Integração ERP / NF-e & Cobrança:** disparo automático de notas fiscais após aprovação da prévia + webhooks para Slack/E-mail.
2. **Portal Self-Service do RH (Janela de Pré-Conferência 48h):** o RH valida o extrato online antes da emissão da NF, eliminando cancelamentos fiscais.
3. **Quarentena Preventiva na Ingestão de `carga_rh`:** bloqueio automático antes de gravar no banco quando um arquivo altera > 10% da base ou traz datas muito retroativas (como a carga de 600 vidas da Delta).
4. **Migração SQLite → PostgreSQL + Trilha Imutável de Fechamento:** persistência de snapshots fechados por competência com ledger formal de ajustes retroativos e integração bidirecional com CRM (HubSpot/Zendesk).
