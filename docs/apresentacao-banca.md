# Guia de Apresentação, Roteiro de Demo e Q&A para a Banca — Medipreço

Este guia foi estruturado para uma apresentação executiva de **15 a 20 minutos** (mais 10 minutos de Q&A), posicionando você como uma **AI Builder Sênior orientada a Customer Success, negócios e precisão de engenharia**.

---

## 1. Sequência Ideal da Apresentação (Estrutura em 7 Blocos / Slides)

| Slide | Bloco | Tempo | Mensagem Central (O que a banca precisa lembrar) |
|---|---|---:|---|
| **1** | **O Problema Real** | 2 min | *"Não é só trocar foto por vídeo: 100% dos 6 clientes do kit têm divergência no processo atual — incluindo um erro silencioso de R$ 2.505 na Bravo, a maior conta (Delta, 63% da receita) a 48 vidas de um degrau de +11,1% no preço e a Aurora com queda de -20,6% contestando 737 vs 718 vidas."* |
| **2** | **A Solução Ponta a Ponta** | 2 min | *"Do contrato assinado até a nota paga: um catálogo modular de 6 dimensões ('Lego Contratual') + um Motor Determinístico único sobre o vídeo bitemporal + Guardiões Pré-Emissão + Extrato Auditável para o RH."* |
| **3** | **Customer Success no Centro** | 2 min | *"A fatura é o momento mais sensível de confiança B2B. Transformamos o fechamento de 'apagador de incêndio' em radar de retenção (GRR), atendimento em <2 min, re-onboarding (Estrela) e expansão (Bravo +10,9%)."* |
| **4** | **Demonstração Ao Vivo (MediClose)** | 6 min | **2 Momentos Uau:** (1) *Responder ao RH em 1 Clique* na Aurora (`737 vs 718` → 19 saídas exatas + CSV); (2) *Simulador Cliff vs Progressiva* na Delta (`+R$ 4.991` por 1 vida a menos!) + Fechamento & PDF. |
| **5** | **Onde Entra (e Não Entra) a IA** | 2 min | *"Regra de ouro: nunca usar LLM para fazer conta financeira. 100% dos cálculos são determinísticos em Python/Decimal (0% alucinação). IA atua apenas nas duas bordas de linguagem natural: ler contratos PDF (com aprovação humana) e redigir respostas de CS ancoradas nos números verificados."* |
| **6** | **Arquitetura & Escolhas Técnicas** | 2 min | *"Simplicidade intencional: Python/FastAPI + React/TypeScript + SQLite (portável para PostgreSQL). Descartamos propositalmente RAG, Vector DB e MCP neste momento para eliminar complexidade e entregar latência de milissegundos (`28 ms`)."* |
| **7** | **Custos, ROI & Próximos Passos** | 2 min | *"Custo de operação em produção para 200 clientes: apenas R$ 462/mês (R$ 2,31/cliente). Mesmo sem contar retenção de churn, o ROI conservador do Ano 1 é +117,1% (payback de 4,7 meses); salvando 1 única conta média/ano, sobe para +206,3% (payback 3,2 meses)."* |

---

## 2. Roteiro Minuto a Minuto da Demonstração Ao Vivo (6 minutos)

> **Preparação antes de abrir a call:** rode `.\run.ps1`, abra `http://127.0.0.1:8000` em janela limpa (zoom 100%) e deixe uma aba pronta no `http://127.0.0.1:8000/docs` (caso perguntem sobre API).

- **Minuto 0:00 – 1:00 | Aba `Painel de CS` (Tela Inicial):**
  - Mostre os 4 KPIs no topo: **7.793 vidas ativas**, **R$ 60.143 (79,5%)** em alerta crítico, cobranças a maior interceptadas e anomalias bloqueadas.
  - Clique na linha da **Delta Benefícios (44/100)** ou **Aurora Logística (52/100)** para abrir os 4 sub-scores e mostrar que o Health Score é **matemático e transparente**, não uma caixa-preta.
  - *Fala sugerida:* *"Em vez de abrir uma planilha fria, o CS já acorda sabendo exatamente quais contas ameaçam nossa receita antes da nota sair."*

- **Minuto 1:00 – 2:45 | Momento Uau #1 — `Responder ao RH em 1 Clique` (Aurora 737 vs 718):**
  - Clique no botão verde **"Responder ao RH em 1 Clique (Aurora 737 vs 718)"**.
  - Mostre o resultado imediato: `737` (corte `26/10 09:00`) → `718` (`31/10`) = **exatas 19 saídas** da carga de `27/10`, divididas em **16 saídas ≤ 26/10 (R$ 160,50)** e **3 saídas em 27/10 (R$ 22,50)**.
  - Alterne entre **E-mail** e **WhatsApp**, destaque a tabela nominal de IDs logo abaixo e mostre o botão **Extrato CSV** e **Imprimir PDF**.
  - Role um pouco para mostrar o gráfico **"O Vídeo do Mês"** evidenciando a queda abrupta de 137 vidas entre `16/10` e `20/10` (sinal de churn que o CS não via antes!).

- **Minuto 2:45 – 4:15 | Momento Uau #2 — `Simulador Cliff` (Retenção da Delta Benefícios):**
  - Clique na aba **`Simulador Cliff`**.
  - Aponte o card vermelho: **5.001 vidas = R$ 45.009 vs. 5.000 vidas = R$ 50.000 (+R$ 4.991/mês por 1 vida a menos!)**.
  - Clique nos botões rápidos `5.001` → `5.000` → `4.950` e mova o slider mostrando no gráfico o "degrau assassino" da linha vermelha contra a curva suave verde-petróleo da **Tabela Progressiva**.
  - Edite rapidamente uma fatia de preço ao vivo e mostre o argumentário pronto para a reunião conjunta de **CS + Comercial**.

- **Minuto 4:15 – 5:15 | Aba `Fechamento & Auditoria` (Visão Financeiro):**
  - Selecione **`2026-09`**: aponte a tag vermelha **`ERRO HUMANO PLANILHA`** na **Bravo Tecnologia** (`499 vidas` cobradas no lugar de `332 titulares` = **+R$ 2.505**).
  - Volte para **`2026-10`**: **desmarque** *"Isolar Estornos (Suporte)"* e mostre a Delta saltar **+R$ 5.400** na hora! Depois mude o relógio para *Data de Processamento* e **desmarque** *"Deduplicar Multi-CNPJ"* para mostrar o Grupo Cedro saltar **+R$ 904** (de 961 para 1.074 vínculos!).
  - Clique na linha do Grupo Cedro para expandir a memória passo a passo e o rateio Hamilton fechando até o centavo.

- **Minuto 5:15 – 6:00 | Aba `Contratos PDF` (Comercial → Motor):**
  - Clique em `delta-beneficios.pdf` ou `bravo-tecnologia.pdf` → mostre o texto extraído da cláusula ao lado do **JSON de 6 dimensões**, as **Ambiguidades Detectadas** e o **Checklist Human-in-the-Loop**.
  - *Fechamento:* *"Assim fechamos o ciclo inteiro: do PDF assinado no Comercial até a nota paga sem atrito pelo RH."*

---

## 3. Como Explicar a Arquitetura e o "Motor Determinístico" em 30 Segundos

> *"Um motor determinístico significa que a matemática do faturamento é 100% exata e reproduzível: para os mesmos eventos do banco e a mesma ficha de contrato, o resultado é sempre idêntico até o último centavo — sem 'chute' de IA e sem erro manual de planilha. Em vez de criar 6 códigos diferentes para 6 clientes, modelei os contratos como um 'Lego de 6 dimensões'. A IA entra apenas onde linguagem natural realmente agrega valor: ler o PDF do contrato novo (com aprovação humana) e redigir a resposta do CS usando exclusivamente os números que o motor já provou."*

---

## 4. Perguntas Prováveis da Banca & Respostas Modelo

### A. Perguntas Técnicas

1. **"Por que você NÃO usou RAG, banco vetorial ou MCP se a vaga é de AI Builder?"**
   - *Resposta:* *"Ser AI Builder Sênior não é empilhar buzzwords — é escolher a ferramenta certa para o risco do negócio. Cada contrato tem 2 páginas (~1.000 tokens); fazer chunking em banco vetorial corre o risco de quebrar uma tabela de faixas no meio e adiciona custo de infra sem ganho. SQL + Motor Determinístico entrega precisão centavo a centavo em `28 ms` e zero alucinação. RAG só faria sentido numa Fase 2 com centenas de aditivos longos e histórico de milhares de tickets de suporte."*

2. **"Como você garante que a LLM não vai inventar um número ao responder ao RH?"**
   - *Resposta:* *"Por separação arquitetural. A LLM não tem acesso ao cálculo — ela recebe um payload determinístico já fechado pelo Python (`737`, `718`, `19 saídas`, `R$ 160,50`) com temperatura baixa (`0.2`) e proibição explícita de alterar números. Além disso, a interface exibe sempre a tabela nominal determinística e o CSV ao lado da mensagem, permitindo conferência visual imediata pelo CS — e se a API externa cair, o modo offline gera o rascunho exato em `0,66 ms`."*

3. **"Como o sistema lida com escala (ex.: 1.000 clientes e 10 milhões de eventos) se hoje usa SQLite em memória?"**
   - *Resposta:* *"O SQLite foi escolhido no MVP para respeitar o kit original (`base.sqlite`) e permitir que vocês rodem tudo localmente sem Docker. Em produção, a camada `EventLedger` migra direto para **PostgreSQL** com tabela particionada por mês (`competencia`), índices compostos `(cliente, data_informada)` e snapshots mensais materializados — evitando recalcular meses já fechados. A lógica de negócio em `billing_engine.py` não muda."*

4. **"Por que vocês usam `Decimal` e método Hamilton no rateio do Grupo Cedro?"**
   - *Resposta:* *"Ponto flutuante (`float`) em Python gera desvios de centavos em somas financeiras (`0.1 + 0.2 != 0.3`). Com `Decimal` + arredondamento `ROUND_HALF_UP` e distribuição do resto em centavos inteiros pelo método de maior resto (Hamilton), garantimos matematicamente que a soma das 3 NFs do Grupo Cedro sempre fecha exatamente com o total do grupo — erro de `R$ 0,00`."*

5. **"Como vocês lidam com privacidade (LGPD), citada em todos os 6 contratos?"**
   - *Resposta:* *"O motor e as chamadas opcionais de IA operam exclusivamente sobre `pessoa_id` pseudonimizado e totais agregados — nenhum CPF, nome completo ou e-mail pessoal sai do ambiente para APIs externas. Além disso, aplicamos validação de upload PDF, neutralização de formula injection no CSV e headers HTTP de segurança."*

---

### B. Perguntas de Negócio, Customer Success e Financeiro

6. **"Na Estrela Indústria, o RH atrasou 43 desligamentos de outubro para 05/11, violando o SLA de 5 dias úteis. Quem deve pagar a diferença?"**
   - *Resposta:* *"Os dados mostram que 76,7% das movimentações da Estrela chegam fora do prazo porque ela manda um arquivo mensal só no dia 5–8. Antes de brigar por R$ 95 (pois o piso de 500 vidas já segura R$ 4.750), minha primeira pergunta seria: **essas 32 pessoas chegaram a usar o benefício na farmácia entre o desligamento e 05/11?** Se usaram, o custo ocorreu e o cliente absorve; se não usaram, podemos usar a exceção de R$ 95 como moeda de troca no re-onboarding para migrar o RH ao `portal_rh` e formalizar a regra de SLA no aditivo."*

7. **"No Grupo Cedro, o rateio de outubro muda mais de R$ 940 entre Lojas Sul e Distribuição dependendo do critério. Qual você defenderia?"**
   - *Resposta:* *"Defenderia **proporção por dias-vida no mês** (`Lojas Sul 29,3% = R$ 2.254,80` e `Distribuição 26,4% = R$ 2.031,41`). Se rateássemos pelo dia do pico (`02/10`), a Lojas Sul pagaria 100% pelas 126 pessoas que ficaram metade do mês na Distribuição; se rateássemos pelo dia `31/10`, aconteceria o oposto. Dias-vida reflete o uso real do mês — e no MediClose o CS consegue simular os 3 critérios ao vivo com a controladoria do cliente para formalizar o padrão."*

8. **"Vocês descobriram que cobramos R$ 2.505 a mais da Bravo Tecnologia em setembro (`NF-01187`). Você avisaria o cliente ou esperaria ele reclamar?"**
   - *Resposta:* *"Com a minha lente de Customer Success, **eu avisaria proativamente amanhã mesmo**, levando a reconciliação completa na mão: reconhecemos o erro de R$ 2.505 na `NF-01187`, compensamos transparentemente com o true-up legítimo de crescimento de Ago–Out (Cláusula 4.4) e mostramos que o novo motor bloqueia esse erro para sempre. A Bravo cresceu +10,9% em 3 meses — é uma conta de expansão! Se ela descobrir sozinha, perdemos a conta por quebra de confiança; se nós nos anteciparmos, blindamos a renovação e abrimos espaço para upsell."*

9. **"Por que não cobrar as 600 vidas da carga errada da Delta se a Cláusula 7.3 diz que ela é responsável pela exatidão da base?"**
   - *Resposta:* *"A Delta representa **63% do faturamento da carteira** e já foi cobrada a mais em Set/Out pela foto do dia 26. Usar a letra fria da Cláusula 7.3 para cobrar R$ 5.400 por uma carga errada que nosso próprio suporte desfez em 48h (sem uso real) seria ganhar R$ 5 mil hoje e arriscar R$ 550 mil/ano em churn. A política inteligente é: checar ausência de uso no app, isentar formalmente o estorno operacional e usar o episódio para implantar quarentena automática de cargas anômalas."*

10. **"Se você fosse contratada amanhã, o que construiria nos primeiros 30 dias?"**
    - *Resposta:* *"Três entregas sequenciais: (1) plugar o motor determinístico em leitura no banco real da Medipreço rodando em paralelo (*shadow mode*) com a planilha no próximo fechamento para provar 100% de acurácia sem risco; (2) liberar o fluxo 'Extrato Auditável + Responder ao RH' para CS já eliminar o gargalo de atendimento; (3) implantar a quarentena de upload de `carga_rh` e alinhar com Comercial/Jurídico o 'Lego de 6 dimensões' para os novos contratos."*

---

## 5. Limitações Honestas & Próximos Passos

- **O que o protótipo ainda não faz:** transmissão de NF-e para ERP, portal logado self-service para o RH, OCR para contratos escaneados em imagem e cruzamento com sinistralidade/uso no app (não presente no banco do kit).
- **Próximos passos de produção (90 dias):**
  - *Dias 1–30:* Shadow mode sobre o PostgreSQL real + webhooks de alerta de CS no Slack.
  - *Dias 31–60:* Integração com ERP/emissor fiscal + quarentena pré-carga para `carga_rh`.
  - *Dias 61–90:* Portal self-service de pré-conferência do RH (48h pré-NF) + dashboard histórico de contestações retroalimentando Comercial e Produto.
