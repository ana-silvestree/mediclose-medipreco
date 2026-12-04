# Proposta Executiva — O Fechamento do Mês na Medipreço

**Entregável 1 · Case AI Builder — Medipreço**  
**Autora:** Ana Silvestre (`github.com/ana-silvestree`) · **Perspectiva Principal:** Customer Success conectado a Financeiro, Comercial e RH do Cliente

---

## 1. Resumo Executivo: Por que "enxergar o vídeo" não basta sozinho

Hoje a Medipreço fecha o mês tirando uma **foto da base** perto do dia 26 e consolidando regras em planilhas manuais. Ao auditar os **6 contratos em PDF**, os **13.085 eventos** e as **28 linhas de `notas_emitidas`** do kit (Ago–Out/2026 + Nov pré-pago), comprovamos que **100% dos 6 clientes apresentam falhas operacionais, contratuais ou de confiança** no modelo atual:

1. **Erro silencioso de planilha (`Bravo Tecnologia` · `NF-01187`):** em Set/26, foram cobradas **499 vidas** (incluindo 167 dependentes gratuitos) em vez de **332 titulares** — **+R$ 2.505,00 cobrados a mais** sem que ninguém percebesse, além da omissão completa da compensação pré-paga (Cláusula 4.4).
2. **Cobrança fora do contrato + risco extremo de churn (`Delta Benefícios` · 63% da receita):** a foto do dia 25/26 ignorou a Cláusula 7.2 (*"ativa por ao menos 1 dia"*), derrubou a contagem abaixo de 5.000 em Set/Out e subiu o preço de R$ 9 para R$ 10/vida (**R$ 2.714 a R$ 4.883 cobrados a mais** no trimestre). Além disso, em `07/10` entrou uma carga errada de **600 vidas** estornada pelo suporte em `09/10` (**R$ 5.400** de risco), e a base real (`5.048` vidas em Out) está a apenas **48 vidas** do *cliff* de 5.000 (+R$ 4.991/mês por 1 vida a menos!).
3. **Atrito direto com RH + sinal silencioso de churn (`Aurora Logística`):** a contestação real do enunciado (*"baixei 718 no dia 31, vocês cobraram 737"*) vem exatamente das **19 saídas** processadas na carga semanal de terça-feira `27/10` (`16` desligadas até `26/10` = R$ 160,50 + `3` em `27/10` = R$ 22,50). Mais grave para CS: a conta perdeu **-20,6% da base** (`878 → 697`, com 137 saídas em 5 dias) no mesmo mês em que fez 44 upgrades Base → Plus.
4. **Descumprimento crônico de SLA (`Estrela Indústria`):** 76,7% das movimentações (135/176) chegaram fora do prazo contratual de 5 dias úteis; 43 saídas de outubro só chegaram em `05/11`, derrubando a base real de `26/10` para **478 vidas** (acionando o mínimo garantido de `500` = R$ 4.750 vs. R$ 4.845 faturados).
5. **Cláusula ignorada (`Faro Serviços`):** o cliente opera via `portal_rh` com 0 dia de atraso, mas o financeiro cobra foto inteira em vez do **pró-rata dia** (Cláusula 4.2).
6. **Subfaturamento + armadilha multi-CNPJ (`Grupo Cedro`):** a foto do dia 26 deixou **R$ 368,00** na mesa (*revenue leakage*) frente ao pico mensal (Cláusula 6.2). Em `13/10`, **126 transferências** entre `Lojas Sul` e `Distribuição` chegaram com 5 dias de defasagem (`14/10` vs. `19/10`), criando sobreposição de **+113 vínculos duplicados (R$ 904)** se não houver deduplicação por `pessoa_id`.

**Conclusão:** o problema da Medipreço não se resolve apenas trocando a foto pelo vídeo. Precisamos de **governança ponta a ponta**: contratos parametrizáveis, motor determinístico auditável, regras claras para retroatividade/estornos e transparência proativa com o RH liderada por Customer Success.

---

## 2. A Solução Ponta a Ponta: Do Contrato Assinado até a Nota Paga

Propomos o **MediClose** operando em **5 etapas encadeadas**, respondendo diretamente às dores de cada área:

### Etapa 1 — Comercial & Onboarding: Catálogo Modular ("Lego de 6 Dimensões")
Para que o **Comercial** continue vendendo modelos variados com segurança de que o backoffice conseguirá cobrar:
- Todo contrato passa a ser configurado em **6 dimensões ortogonais** (sem código específico por cliente):
  1. `Unidade`: vidas vs. titulares
  2. `Contagem`: foto em dia de corte vs. ≥1 dia ativo vs. pico diário vs. pró-rata dia
  3. `Preço`: fixo vs. por plano vs. tabela escalonada (recomendando **progressiva** no lugar de *cliff*)
  4. `Pagamento`: pós-pago vs. pré-pago com true-up
  5. `Faturamento/CNPJ`: NF única vs. consolidada na matriz vs. rateio proporcional multi-CNPJ (Hamilton)
  6. `Política Temporal`: SLA de envio, estornos operacionais e mínimo garantido
- Ao subir o PDF assinado, o sistema extrai os parâmetros sugeridos, **alerta sobre cláusulas ambíguas ou perigosas** (como o degrau de 5.000 vidas da Delta) e exige aprovação em checklist antes da 1ª cobrança.

### Etapa 2 — Ingestão Limpa ("O Vídeo Bitemporal")
- Manter explicitamente os dois relógios: **`data_informada`** (fato de negócio) e **`data_processamento`** (ciência da Medipreço).
- **Trava de Estorno Operacional (`is_reversal`):** cargas erradas desfeitas pelo suporte (como as 600 vidas da Delta) são vinculadas ao lote original e excluídas da contagem faturável, mantendo trilha completa de auditoria.
- **Deduplicação no nível do contrato (`DISTINCT pessoa_id`):** transferências entre CNPJs do mesmo grupo (Grupo Cedro) nunca geram dupla cobrança.
- **Quarentena preventiva (Fase 2):** arquivos de `carga_rh` com variação > 10% ou datas muito retroativas entram em revisão antes de poluir a base.

### Etapa 3 — Financeiro: Motor Determinístico + Guardiões Pré-Emissão
- O motor calcula toda a carteira em segundos com precisão `Decimal` e gera uma **Prévia de Fechamento** com guardiões automáticos:
  - Bloqueia erro de unidade (`vidas` vs. `titulares` — impediria `NF-01187` da Bravo).
  - Sinaliza variação brusca, mudança de faixa, ativação de mínimo garantido e desvios de SLA.
- **Política de Fechamento Imutável + Ledger de Ajustes:** nunca reabrir ou cancelar NF já emitida por retroatividade. Movimentações retroativas legítimas dentro do SLA geram automaticamente uma **linha transparente de Ajuste Retroativo (Crédito/Débito)** na competência seguinte.

### Etapa 4 — Customer Success: Saúde Proativa & "Responder ao RH em 1 Clique"
- O mesmo motor alimenta o **Billing Health Score** de cada conta, alertando CS *durante* o mês (ex.: demissão em massa de 137 vidas na Aurora em `20/10`; Delta a 48 vidas do cliff; Estrela violando SLA; Bravo crescendo +10,9% pronta para expansão).
- Quando o RH questiona uma fatura, o CS gera em 1 clique o **Extrato Auditável** (gráfico diário + lista nominal de quem saiu/entrou + cláusula) e a resposta pronta para E-mail/WhatsApp.

### Etapa 5 — RH do Cliente: Pré-Conferência & Nota Paga sem Atrito
- O RH recebe o **Extrato Auditável** junto à pré-fatura (janela de conferência de 48h em produção), conferindo o número antes mesmo da emissão da NF — reduzindo contestações, cancelamentos fiscais e atraso no recebimento (DSO).

---

## 3. Políticas Recomendadas para as 4 Ambiguidades Encontradas nos Contratos

| Contrato | Ambiguidade Encontrada no PDF | Política Padrão Recomendada (Configurável no MediClose) |
|---|---|---|
| **Bravo Tecnologia** | Cláusula 4.4 não define a métrica de *"titulares efetivamente ativos"* no true-up pré-pago. | **Posição do dia 26 do mês de referência** (simétrica à emissão antecipada e trivial de conferir pelo RH) ou **média diária pró-rata** em aditivo. |
| **Faro Serviços** | Cláusula 4.2 prevê pró-rata dia sem definir divisor (30 vs. dias reais) nem dia de saída. | **Dias reais do mês calendário (`28/29/30/31`)**, inclusivo da entrada e exclusivo do dia de saída (ativo ao final do dia). |
| **Grupo Cedro** | Cláusula 6.3 não define qual base usar na *"proporção das vidas"* do rateio multi-CNPJ. | **Proporção pelos dias-vida de cada CNPJ no mês** (mais justa em meses de transferência como Outubro) + **método Hamilton** (erro = R$ 0,00). |
| **Delta Benefícios** | Cláusula 7.1 não explicita faixa cheia vs. progressiva; Cláusula 7.3 vs. estorno de suporte. | Honrar a faixa atual no contrato vigente + **propor migração para tabela progressiva na renovação**; isentar estornos aprovados pelo suporte mediante checagem de ausência de uso no app. |
| **Estrela Indústria** | Cláusula 5.3 exige 5 dias úteis, mas omite a consequência financeira do atraso. | Desligamentos fora do SLA não geram crédito retroativo automático (salvo exceção aprovada + checagem de uso), mantendo piso de 500 vidas + plano de migração do RH para o portal. |

---

## 4. Por Onde Começar vs. O Que Deixar de Fora Agora (Priorização)

- **Construído Agora (MVP — Máximo Retorno em 5 Dias):**
  1. Motor determinístico modular cobrindo 100% dos 6 modelos reais sobre `base.sqlite` + conciliação retroativa.
  2. Painel de Customer Success com Health Score e alertas proativos.
  3. **Fluxo "Responder ao RH em 1 Clique"** + Extrato Auditável (CSV/PDF) resolvendo a dor real da Aurora (`737 vs 718`).
  4. **Simulador Comercial *Cliff* vs. Tabela Progressiva** atacando o risco de churn na Delta (63% da receita).
  5. Leitor de Contratos PDF → `ContractRuleSpec` + detector de ambiguidades.
- **Deixado de Fora Propositalmente (Fase 2 — Evitando Over-engineering):**
  - Integração real com ERP/emissor de NF-e (depende do stack interno da Medipreço).
  - RAG / Vector DB / Embeddings e MCP Server (complexidade desnecessária para contratos curtos e contas determinísticas).
  - Portal autenticado multi-tenant para RH e quarentena em tempo real de upload de planilhas.

---

## 5. Perguntas Estratégicas que Faria na 1ª Semana na Medipreço

1. **Cruzamento com uso real (sinistro):** *"As 32 pessoas desligadas com atraso na Estrela e as 600 da carga errada da Delta chegaram a comprar medicamentos no app nesse intervalo?"* (define juridicamente e financeiramente quem absorve retroativos e estornos).
2. **Governança de SLA:** *"Comercial e Jurídico topam explicitar nos novos contratos que desligamentos informados após 5 dias úteis passam a valer a partir da data de processamento?"*
3. **Alinhamento de corte vs. carga mensal:** *"Para parceiros que só fecham folha e enviam carga no 1º–3º dia útil do mês seguinte (Delta, Estrela), podemos migrar o fechamento para o 4º dia útil em vez do dia 26?"*
4. **Revisão da tabela da Delta:** *"Qual é a margem mínima alvo para propormos proativamente uma tabela progressiva à Delta antes que ela cruze o degrau de 5.000 vidas?"*
5. **Stack fiscal atual:** *"Qual ERP/emissor de NF-e e qual CRM de CS a Medipreço utiliza hoje para priorizarmos os dois primeiros webhooks da Fase 2?"*
