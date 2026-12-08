# Cálculos Eng — acordo fechado dos engenheiros APS

Calculadora estática do **acordo informado como fechado**, para estimar quanto será pago **à vista na conta bancária** e quanto será destinado **à conta vinculada do FGTS**. A interface possui **seis entradas financeiras obrigatórias** da primeira página do cálculo Blanco; os percentuais e a forma de pagamento não podem ser alterados.

## Condições fixas

- Deságio de **20% sobre o crédito bruto global** do reclamante (verbas + FGTS).
- Honorários contratuais de **14% sobre o bruto remanescente**, incluídas as verbas e o FGTS.
- Honorários totais abatidos do **recebimento direto bancário**; a parcela correspondente ao FGTS também é paga pelo crédito direto, sem reduzir duas vezes o depósito de FGTS.
- Pagamento **único à vista**. Não há seleção de parcelamento, deságio sobre juros, outras taxas de deságio, investimento ou cenários alternativos.

O FGTS é indicado separadamente como depósito na **conta vinculada**, sem presumir saque imediato ou depósito em conta bancária. O resultado detalha principal corrigido, juros, FGTS original, deságio e depósito remanescente. O deságio e a base de honorários são premissas do acordo informado, sujeitas à conferência do termo homologado.

### Fidelidade à metodologia Blanco

A calculadora utiliza exclusivamente os seis valores da planilha Blanco adotada como base do acordo, preservando as incidências e os reflexos originais. Não recalcula o FGTS a partir de outras verbas, não acrescenta reflexos e não altera o crédito individual. Informe os seis valores da mesma planilha e data de liquidação. O FGTS já está incluído no total bruto; não o some novamente.

## Origem dos seis valores (página 1 da planilha Blanco)

1. Quadro "Resumo do Cálculo" → linha "Total" → coluna "Valor Corrigido".
2. Quadro "Resumo do Cálculo" → linha "Total" → coluna "Juros".
3. Quadro "Resumo do Cálculo" → linha "FGTS 8%" → coluna "Valor Corrigido".
4. Quadro "Resumo do Cálculo" → linha "FGTS 8%" → coluna "Juros".
5. Quadro "Descrição de Créditos e Descontos do Reclamante" → "Líquido Devido ao Reclamante".
6. No mesmo quadro → "Dedução de Contribuição Social" (INSS do reclamante, em valor positivo; informe zero se não houver desconto).

**Não** usar o "Total Devido pelo Reclamado", que inclui também rubricas de outros credores/encargos patronais, nem incorporar honorários de sucumbência à base contratual.

### Pagamento separado aos patronos

O resultado discrimina os honorários contratuais já abatidos do crédito do reclamante e destinados aos patronos. Há ainda um campo opcional para transcrever a sucumbência líquida **confirmada no acordo** (referência original: “Honorários líquidos para patronos do reclamante”, no quadro “Descrição de Débitos do Reclamado por Credor” do Blanco). A sucumbência é uma obrigação adicional da APS, não integra a base contratual e não altera o líquido bancário ou FGTS do reclamante. Não se presume deságio sobre a sucumbência. Sem valor confirmado, a parcela e o total dos patronos ficam como “Não informado”.

## Como identificar os seis campos

A página principal inclui um **mapa visual ilustrativo** com os títulos dos quadros do Blanco e os marcadores 1–6. Os quatro primeiros são as interseções de **FGTS 8%** e **Total** com as colunas **Valor Corrigido** e **Juros**; o quinto é a linha **Líquido Devido ao Reclamante** e o sexto é a **Dedução de Contribuição Social (INSS)** no quadro inferior esquerdo. O IRRF original é obtido pela diferença, considerando que os únicos descontos no resumo Blanco são FGTS, INSS e IRRF.

O botão **Testar com exemplo fictício** demonstra a calculadora sem divulgar valores reais de empregados. O exemplo não é um pré-preenchimento de processo individual: ao calcular o próprio crédito, substitua todos os valores.

## Cálculo

    Bruto original = Total corrigido + Total juros
    FGTS original = FGTS corrigido + FGTS juros

    Deságio global = 20% × Bruto original
    Bruto após deságio = Bruto original − Deságio global

    FGTS vinculado = FGTS original − (20% × FGTS original)
    IRRF original = Bruto original − FGTS original − INSS original − Líquido original
    INSS após deságio = INSS original × 80%
    IRRF após deságio = IRRF original × 80%
    Direto antes dos honorários = Bruto após deságio − FGTS vinculado − INSS após deságio − IRRF após deságio

    Base honorários = Bruto após deságio (verbas + FGTS)
    Honorários contratuais = 14% × Base honorários

    Na conta bancária = Direto antes dos honorários − Honorários contratuais
    Total econômico líquido = Na conta bancária + FGTS vinculado
    Percentual líquido = Total econômico líquido / Bruto original

O motor usa valores inteiros em centavos internamente, arredondados em cada etapa. Se o crédito bancário não cobrir os honorários, o aplicativo informa o saldo pendente e o desconta do total econômico, sem exibir depósito bancário negativo.

A retenção bruta **teórica**, sem as retenções já existentes na planilha, é de **68,80%** do bruto original (80% × 86%). O percentual econômico efetivo pode ser menor porque o "Líquido Devido ao Reclamante" já contém descontos, como IRPF.

**Limitação importante:** este cálculo proporcionaliza os descontos já refletidos no líquido original; **não recalcula a tributação nem substitui a liquidação jurídica ou contábil**. INSS e IRRF são discriminados mesmo quando zerados. A natureza, a tributação e a forma de quitação de FGTS precisam ser confirmadas conforme o termo do acordo.

## Execução e testes

A aplicação funciona localmente abrindo o arquivo index.html, sem servidor nem armazenamento de dados. O repositório contém somente o motor fixo settlement-core.js, a interface app.js e o estilo principal styles.css.

Node.js 22+ para testar:

    node --check settlement-core.js
    node --check app.js
    node --test tests/*.test.cjs

Os testes usam apenas números fictícios e validam percentuais imutáveis, FGTS e honorários, depósito bancário, total recebido, validação e preenchimento dos seis campos.
