# Como Usei a Inteligência Artificial (No Processo e na Solução)

**Entregável 3 · Case AI Builder — Medipreço**  
Este documento descreve com total transparência **como a IA foi utilizada na construção deste case** e **onde (e por que) ela faz — ou não faz — parte da solução MediClose**.

---

## 1. Como a IA Foi Usada no Meu Processo de Construção

O desenvolvimento foi conduzido de forma estruturada em **3 Sprints** (Descoberta → Implementação → Validação/Entrega), usando o assistente agêntico (**Antigravity / Gemini**) como par de engenharia, análise forense de dados e arquitetura — sempre com validação crítica humana sobre cada número e decisão de produto.

### Principais Etapas e Prompts Utilizados

1. **Sprint 1 — Análise Forense Integral antes de Escrever uma Linha de Código**
   - *Estratégia:* proibi explicitamente a IA de programar antes de ler os 6 PDFs, o `LEIA-ME.md` e cruzar cada uma das 28 linhas de `notas_emitidas` contra os 13.085 eventos de `base.sqlite`.
   - *O que a IA acelerou:* geração rápida de scripts Python exploratórios em `scratch/` que revelaram todas as 6 armadilhas escondidas nos dados (o erro humano de `499 vidas vs 332 titulares` na `NF-01187` da Bravo; as exatas `19 saídas` de `27/10` na Aurora explicando `737 vs 718`; o estorno de `600 vidas` via `suporte_medipreco` na Delta; os `76,7%` de atraso de SLA na Estrela; o pró-rata ignorado na Faro; e as `126 transferências` assíncronas com 5 dias de defasagem no Grupo Cedro).
   - *Intervenção humana decisiva:*
     - Corte consciente de escopo técnico: pedi para **remover elaborações de RAG / Embeddings / MCP** e focar em um **Motor Determinístico palpável em números**, fácil de auditar e defender.
     - Priorização de valor de negócio: selecionei especificamente os **2 fluxos interativos de maior brilho para CS e Comercial** (*"Responder ao RH em 1 Clique"* + *"Simulador Comercial Cliff vs. Progressiva"*) em vez de inflar telas secundárias.

2. **Sprint 2 — Implementação Guiada por Testes (`pytest`)**
   - *Estratégia:* construção do núcleo determinístico (`ledger.py`, `billing_engine.py`, `guardrails.py`, `reconciler.py`, `cs_health.py`), API FastAPI e frontend React + TypeScript com validação automatizada contra os números forenses.
   - *Erros reais capturados e corrigidos durante o processo:*
     - **Bug 1 (quebra de linha no PDF da Delta):** o `pypdf` extraiu `"ao menos 1 (um)\ndia"`, fazendo o parser inicial classificar a Delta como `snapshot_day`; corrigido com normalização de espaços (`re.sub(r"\s+", " ", ...)`) e travado por teste automatizado dos 6 PDFs.
     - **Bug 2 (calibração de Health Score):** o smoke test HTTP revelou que a Delta (63% da receita, a 48 vidas do cliff) tinha ficado com score `56` (`Atenção`) por 1 ponto; recalibramos o sub-score de tendência contínua negativa para refletir `Crítico (44/100)` e deixamos os textos dos cards 100% dinâmicos.
     - **Bug 3 (cut-off 09:00 vs 23:59 na Bravo):** o teste da Bravo evidenciou 1 titular admitido em `26/08` após as `09:00` (`332` às `09:00` vs `333` às `23:59`), reforçando a importância de registrar o timestamp exato na trilha de auditoria.

3. **Sprint 3 — Hardening, Benchmark Medido e Modelagem Conservadora de ROI**
   - Adição de cache bitemporal no `EventLedger` (reduzindo o dashboard de `1.197 ms` para **`28 ms`** — ganho de 42×), validações de segurança (`path traversal`, assinatura `%PDF-`, neutralização de *CSV formula injection*, headers HTTP) e 16 testes cobrindo fluxos felizes, erros e qualidade da IA.

---

## 2. Onde a IA Entra na Solução MediClose — e Onde Ela É Proibida

### Onde a IA NÃO entra (e por quê)
- **Cálculo de faturamento, deduplicação, rateio e detecção de anomalias numéricas:** **0% LLM, 100% código determinístico em Python com precisão `Decimal`**.
  - *Motivo:* modelos de linguagem são probabilísticos e podem errar centavos, datas ou somas. Faturamento B2B exige reprodutibilidade absoluta (mesma entrada = mesma saída até o último centavo).
- **RAG / Banco Vetorial / Embeddings:** **descartados intencionalmente**.
  - *Motivo:* contratos têm ~2 páginas (~1.000 tokens). Passar a cláusula estruturada + números verificados do SQL elimina erros de *chunking* em tabelas de preços e zera custo de infraestrutura vetorial.

### Onde a IA entra (e por que agrega valor real)
1. **Onboarding de Contratos PDF (`backend/app/ai/contract_extractor.py`):**
   - *Problema:* contratos chegam em linguagem jurídica não estruturada (PDFs redigidos de formas diferentes pelo Comercial/Jurídico).
   - *Papel da IA:* lê a cláusula de remuneração, propõe a ficha estruturada (`ContractRuleSpec` JSON), identifica ambiguidades contratuais e sugere itens de checklist de onboarding — **sempre com aprovação humana obrigatória (Human-in-the-Loop)** antes de ativar a regra.
2. **Fluxo "Responder ao RH em 1 Clique" (`backend/app/ai/rh_responder.py`):**
   - *Problema:* o CS precisa traduzir logs técnicos de eventos (`data_informada` vs `data_processamento`, IDs, planos) em uma explicação clara, empática e comercialmente hábil para o RH (por E-mail ou WhatsApp).
   - *Papel da IA:* recebe **exclusivamente os números já provados pelo motor determinístico** (ex.: `737`, `718`, `19 saídas`, `16 ≤ 26/10 = R$ 160,50`) com instrução estrita de *nunca alterar ou inventar valores* e redige a mensagem pronta para envio.
3. **Resiliência e Privacidade (LGPD):**
   - A camada de IA suporta **Gemini 2.5 Flash** e **OpenAI GPT-4o-mini** via `.env`, mas possui **fallback determinístico offline completo** — garantindo que a aplicação rode sem custos e sem falha mesmo sem chave de API ou diante de indisponibilidade externa.
   - **Zero PII** (nome, CPF, e-mail de beneficiários) é enviado a APIs externas — apenas `pessoa_id` pseudonimizado e totais agregados.
