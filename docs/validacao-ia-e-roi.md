# Validação Técnica, Avaliação da Inteligência Artificial e Viabilidade Financeira (ROI)

Este documento reúne as evidências empíricas coletadas na **Sprint 3** do projeto **MediClose** (Case AI Builder — Medipreço), diferenciando rigorosamente **resultados medidos** (sobre os dados do kit e benchmarks locais) de **projeções financeiras** (com todas as premissas declaradas).

---

## 1. Resultados Medidos nos Testes Funcionais e Benchmark de Desempenho

### 1.1. Cobertura da Suíte Automatizada (`pytest`)
Execução real: **`16 passed in 2.46s`** (`backend/tests/test_billing_engine.py` e `backend/tests/test_validation_and_ai.py`).

| Categoria Validada | Casos Cobertos | Status |
|---|---|---|
| **Integridade do Banco (`base.sqlite`)** | Leitura somente-leitura (`mode=ro`), 6 contratos, 9 CNPJs, 10.276 pessoas, 7.793 vidas ativas em 12/11/2026, 28 linhas em `notas_emitidas`. | PASS |
| **Motor Determinístico (6 modelos)** | Aurora multi-plano (`737 vs 718` = 19 saídas exatas), Bravo pré-pago + erro humano `NF-01187` (`+R$ 2.505,00`), Delta `≥1 dia` + isolamento de estorno de 600 vidas (`R$ 5.400`), Estrela mínimo 500 + SLA 5d úteis (`76,7%` fora do prazo), Faro pró-rata dia (inclusivo/exclusivo), Grupo Cedro pico deduplicado (`961` vs `1.074`) + rateio Hamilton (`R$ 0,00` de erro de centavos). | PASS |
| **Simulador Comercial (*Cliff*)** | Prova exata do salto de `+R$ 4.991,00` (`5.001 × R$ 9 = R$ 45.009` vs `5.000 × R$ 10 = R$ 50.000`) e distância real de 48 vidas da Delta em Out/26. | PASS |
| **Tratamento de Erros & Validações** | Competência inválida (`400`), cliente inexistente (`404`), data malformada (`400`), volume simulado fora do intervalo (`400`). | PASS |
| **Segurança Básica & LGPD** | Bloqueio de *path traversal* em PDF (`400`), validação de extensão e assinatura `%PDF-` (`400`), limite de 5 MB (`413`), neutralização de *CSV formula injection* (`=`, `+`, `-`, `@`), headers HTTP (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) e zero PII enviado a LLMs. | PASS |
| **Frontend & Integração HTTP** | `tsc --noEmit && vite build` com 0 erros; smoke test HTTP (`GET /`, `/api/health`, `/api/cs/dashboard`, `POST /api/cs/rh-responder`, `POST /api/commercial/simulate-tiers`) retornando `200 OK`. | PASS |

### 1.2. Benchmark Real de Latência (Medido Localmente — 13.085 Eventos)

| Operação / Endpoint | Latência Fria (Cold) | Latência Aquecida (Warm / Cache) | Observação |
|---|---:|---:|---|
| Carga inicial do `EventLedger` (`base.sqlite`) | `111,20 ms` | — | Executada 1× no startup da API |
| `GET /api/cs/dashboard` (trimestre + Health Score) | `1.196,91 ms` | **`28,08 ms`** | Ganho de **42×** com cache bitemporal |
| `POST /api/reconciliation/2026-10` (6 clientes) | `2,64 ms` | **`2,28 ms`** | Fechamento completo + guardiões |
| `POST /api/cs/rh-responder` (Aurora 737 vs 718) | `1,49 ms` | **`0,66 ms`** | Modo determinístico offline |
| `POST /api/commercial/simulate-tiers` | `0,36 ms` | **`0,31 ms`** | Curva completa (20 pontos + fatias) |
| `POST /api/contracts/extract-kit` (todos os 6 PDFs) | `68,86 ms` | **`64,45 ms`** | ~`10,7 ms` por PDF real do kit |

---

## 2. Validação da Inteligência Artificial

No **MediClose**, a IA foi posicionada com disciplina de engenharia: **nunca executa contas financeiras** (100% delegadas ao motor determinístico) e atua nas **duas bordas de linguagem natural** — (1) leitura de contratos PDF com detecção de ambiguidades e checklist de revisão humana; (2) redação de resposta para CS/RH ancorada exclusivamente nos números verificados do motor.

### 2.1. Matriz de Avaliação da Camada de IA

| Critério Avaliado | Resultado Medido / Verificado | Evidência e Mecanismo de Controle |
|---|---|---|
| **Precisão das Classificações (PDF → Regra)** | **100% (6/6 contratos do kit)** nas 7 dimensões avaliadas (`billing_unit`, `counting_method`, `pricing_model`, `payment_timing`, `invoice_splitting`, `minimum_lives`, `sla_business_days`). | Validado em `test_all_6_contracts_pdf_extraction_full_precision`. Corrigido durante testes um bug real de quebra de linha (`\n`) em `delta-beneficios.pdf` normalizando espaços antes do parsing. |
| **Qualidade & Coerência das Respostas (CS → RH)** | Alta aderência contextual e tom consultivo em E-mail e WhatsApp. | Cita cláusula contratual exata, separa saídas ≤ corte (`16` = `R$ 160,50`) das saídas pós-corte (`3` = `R$ 22,50`) e sugere próximo passo construtivo sem travar pagamento. |
| **Risco de Alucinação Numérica** | **0% no modo determinístico**; mitigado severamente no modo LLM via *prompt grounding* + temperatura `0.1–0.2` + exibição obrigatória da tabela determinística lado a lado. | Validado por `test_ai_rh_responder_zero_hallucination_and_channels`: os números exatos (`737`, `718`, `19`, `16`, `160,50`, `22,50`) provêm do motor e nunca são inferidos pela LLM. |
| **Tratamento de Informações Insuficientes** | Validado para divergência zero (`count_a == count_b`) e PDFs escaneados/corrompidos. | Quando não há diferença entre duas datas, o sistema **não inventa causa** — informa que as datas são idênticas e orienta o CS a perguntar o filtro/data exata do RH (`test_ai_rh_responder_handles_insufficient_info_zero_diff`). PDFs sem texto extraível retornam `400` solicitando OCR. |
| **Tempo de Resposta** | **`0,66 ms` (offline)** · **`1,5 s – 3,5 s` (projetado via API Gemini 2.5 Flash / GPT-4o-mini)** | Timeout defensivo de `20 s` com fallback automático para modo determinístico se a API externa oscilar. |
| **Consumo Estimado de Tokens (Modo LLM)** | **~1.200 tokens/interação** (RH Responder: ~800 entrada + ~400 saída) · **~3.800 tokens/contrato** (PDF Onboarding: ~3.000 entrada + ~800 saída). | Custo por interação com Gemini 2.5 Flash / GPT-4o-mini ≈ **US$ 0,0012 – US$ 0,0020** (~**R$ 0,007 – R$ 0,011**). |

### 2.2. Limitações Identificadas e Documentadas
1. **PDFs escaneados (imagem sem camada de texto):** o `pypdf` extrai apenas texto nativo; contratos digitalizados em imagem exigem etapa prévia de OCR (ex.: Document AI / Tesseract) em produção.
2. **Cláusulas altamente atípicas em contratos novos:** o parser determinístico cobre os 6 padrões do catálogo modular da Medipreço; contratos totalmente fora do catálogo exigem ativação da API de LLM + validação humana obrigatória no checklist.
3. **Sem acesso a dados de sinistro/utilização no app:** a base fornecida contém movimentação cadastral, não transações em farmácia — portanto, recomendações sobre créditos retroativos (Aurora/Estrela) e estornos (Delta) explicitam a necessidade de checar uso real no app antes de conceder abatimento.

---

## 3. Validação Financeira, Custos Operacionais e Cálculo de ROI

> **Transparência Metodológica:** Todos os valores em reais utilizam taxa ilustrativa **1 USD = R$ 5,50** e preços públicos de referência de nuvem/LLM (2025/2026). **Resultados medidos no kit** e **projeções de produção** estão rigorosamente separados.

### 3.1. Custos Unitários e Cenários de Utilização (Produção Gerenciada)

**Premissas de uso mensal por cliente ativo:**
- 1 fechamento determinístico mensal + 1 briefing de CS + média de 3 interações/mês no fluxo de atendimento ao RH (~11.000 tokens totais/cliente/mês quando em modo LLM; R$ 0 em tokens no modo determinístico offline).

| Métrica de Custo | Baixa Utilização (30 clientes · ~20k vidas) | Média Utilização (200 clientes · ~150k vidas) | Alta Utilização (1.000 clientes · ~800k vidas) |
|---|---:|---:|---:|
| **API de LLM (Gemini 2.5 Flash / GPT-4o-mini)** | R$ 1,65 / mês | R$ 11,00 / mês | R$ 66,00 / mês |
| **Banco de Dados (PostgreSQL Gerenciado)** | R$ 82,50 / mês | R$ 192,50 / mês | R$ 770,00 / mês |
| **Hospedagem (API FastAPI + Web Estático)** | R$ 55,00 / mês | R$ 165,00 / mês | R$ 660,00 / mês |
| **Armazenamento (PDFs/Extratos — retenção 5 anos)** | R$ 2,75 / mês | R$ 11,00 / mês | R$ 55,00 / mês |
| **Observabilidade / E-mail / Webhooks** | R$ 0,00 (free tier) | R$ 82,50 / mês | R$ 330,00 / mês |
| **Custo Mensal Total Estimado (OpEx)** | **R$ 141,90 / mês** | **R$ 462,00 / mês** | **R$ 1.881,00 / mês** |
| **Custo Anual Operacional (12 meses)** | **R$ 1.702,80 / ano** | **R$ 5.544,00 / ano** | **R$ 22.572,00 / ano** |
| **Custo por Cliente / Mês** | **R$ 4,73** | **R$ 2,31** | **R$ 1,88** |
| **Custo por Interação de IA (somente tokens)** | **R$ 0,011** | **R$ 0,009** | **R$ 0,008** |
| **Custo de Tecnologia por Atendimento CS** *(assumindo 20% dos clientes com 1 dúvida/mês; infra diluída)* | **R$ 23,65** *(6 atend./mês)* | **R$ 11,55** *(40 atend./mês)* | **R$ 9,41** *(200 atend./mês)* |

*(Nota: Em modo local/MVP — como entregue neste repositório — o custo de execução é **R$ 0,00**.)*

### 3.2. Resultados Medidos Diretamente nos Dados Fictícios do Kit (6 Clientes · Ago–Out/2026)

Sem extrapolações — valores auditados diretamente em `base.sqlite` (receita faturada no trimestre: **R$ 228.356,50**):
- **Erro humano silencioso interceptado (`NF-01187` Bravo):** **R$ 2.505,00** cobrados a mais sobre 167 dependentes gratuitos.
- **Cobrança distorcida por ignorar Cláusula 7.2 (Delta Set/Out):** **R$ 2.714,00 a R$ 4.883,00** (diferença líquida no trimestre por cair na faixa de R$ 10/vida na foto do dia 25/26).
- **Anomalias bloqueadas antes de virar fatura:** **R$ 5.400,00** (estorno de 600 vidas da Delta em Out) + **R$ 904,00** (dupla contagem nas 126 transferências do Grupo Cedro) = **R$ 6.304,00**.
- **Receita recuperada (*revenue leakage*):** **R$ 368,00** no Grupo Cedro (pico real vs foto) + **R$ 210,00 a R$ 645,00** em compensações pré-pagas de crescimento da Bravo (Ago e Out).
- **Receita mensal sob alerta proativo de CS em Out/26:** **R$ 60.143,00 (79,5% da carteira)** nas 3 contas críticas (`Delta`, `Aurora` e `Estrela`).

### 3.3. Projeção Conservadora de Retorno Financeiro, ROI e Payback (Cenário Médio — 200 Clientes)

**Premissas explícitas declaradas (projeção — não medição de produção):**
1. **Investimento inicial de produtização (CapEx único):** `R$ 18.000,00` (estimativa de 1 mês de engenharia para integração ERP/NF-e, autenticação e deploy produtivo).
2. **Custo Operacional Ano 1 (OpEx):** `R$ 462,00 × 12 = R$ 5.544,00` → **Custo Total Ano 1 = R$ 23.544,00**.
3. **Economia de horas do Financeiro:** redução de `16h/mês` (fato citado no enunciado: ~2 dias) para `1h/mês` de revisão assistida = **15h economizadas/mês** × `R$ 80/h` (custo-hora com encargos) = **R$ 1.200,00/mês** (**R$ 14.400,00/ano**).
4. **Economia de horas de Atendimento de CS:** `40` contestações/dúvidas de fatura por mês (20% dos 200 clientes); redução conservadora de `45 min` para `5 min` por atendimento (`40 min` economizados = `0,67h`) → **26,8h/mês** × `R$ 75/h` = **R$ 2.010,00/mês** (**R$ 24.120,00/ano**). *(Redução de custo de mão de obra por atendimento: de **R$ 56,25** para **R$ 6,25**, economia de **-88,9%** por ticket!)*
5. **Recuperação de *Revenue Leakage*:** taxa observada no kit foi `~0,32%/mês`; aplicamos metade dessa taxa (**0,15%/mês**) sobre carteira média projetada de `R$ 700.000/mês` (200 clientes × ticket médio `R$ 3.500`) = **R$ 1.050,00/mês** (**R$ 12.600,00/ano**).
6. **Impacto conservador em Retenção (Churn Evitado):** evitar a perda de apenas **1 cliente médio no ano** (`R$ 3.500/mês × 12 = R$ 42.000 ARR`), contabilizando conservadoramente **50% de margem bruta** = **R$ 21.000,00/ano** (mantido em linha separada para não inflar o ROI operacional puro!).
7. **Potencial de Expansão (Upsell):** tratado como *upside* não incluído na conta de ROI (ex.: conversão de contas em crescimento como a Bravo `+10,9%` ou replicação dos `44 upgrades` Base → Plus da Aurora).

#### Fórmula e Resultados do ROI e Payback

$$\text{ROI} = \frac{\text{Benefício Financeiro} - \text{Custo Total}}{\text{Custo Total}} \times 100$$

| Cenário de Análise (200 clientes) | Benefício Anual Projetado | Custo Total | **ROI** | **Payback** |
|---|---:|---:|---:|---:|
| **Ano 1 — Conservador Puro** *(somente Eficiência Financeiro + CS + Leakage, sem contar retenção)* | R$ 51.120,00 | R$ 23.544,00 *(CapEx + OpEx)* | **+117,1%** | **4,7 meses** *(~5 meses)* |
| **Ano 1 — Conservador com Retenção** *(inclui 1 única conta média preservada a 50% margem)* | R$ 72.120,00 | R$ 23.544,00 *(CapEx + OpEx)* | **+206,3%** | **3,2 meses** |
| **Ano 2+ — Recorrente Puro** *(somente OpEx operacional, sem retenção)* | R$ 51.120,00 | R$ 5.544,00 *(OpEx)* | **+822,1%** | Imediato *(OpEx < 11% do ganho)* |

**Conclusão financeira:** mesmo descartando 100% dos ganhos de retenção e expansão, a economia operacional de Financeiro + CS somada a uma fração conservadora de recuperação de *revenue leakage* paga a implantação em menos de **5 meses** e gera retorno superior a **117% já no primeiro ano**.
