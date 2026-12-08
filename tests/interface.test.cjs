const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const calc = require('../settlement-core.js');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const htmlIds = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
const inputIds = ['valorCorrigido', 'juros', 'fgtsCorrigido', 'fgtsJuros', 'liquidoOriginal', 'inssOriginal'];

function fakeElement(value = '') {
  return {
    value, textContent: '', innerHTML: '', className: '', focused: false,
    events: {},
    addEventListener(name, fn) { (this.events[name] ||= []).push(fn); },
    emit(name) { (this.events[name] || []).forEach((fn) => fn()); },
    focus() { this.focused = true; }
  };
}

function startApp() {
  const elements = {};
  const values = {
    valorCorrigido: '100.000,00',
    juros: '20.000,00',
    fgtsCorrigido: '8.000,00',
    fgtsJuros: '2.000,00',
    liquidoOriginal: '105.000,00', inssOriginal: '0,00'
  };
  const document = {
    getElementById(id) {
      assert.ok(htmlIds.has(id), 'ID não encontrado no HTML: ' + id);
      return (elements[id] ||= fakeElement(values[id] || ''));
    }
  };
  let printed = 0;
  vm.runInNewContext(fs.readFileSync(path.join(root, 'app.js'), 'utf8'), {
    document,
    window: { CalculosEngCalc: calc, print() { printed += 1; } }
  }, { filename: 'app.js', timeout: 3000 });
  return { elements, printed: () => printed };
}

test('Tela apresenta exclusivamente as condições fechadas e campos do Blanco', () => {
  assert.match(html, /20%/);
  assert.match(html, /14%/);
  assert.match(html, /À vista/);
  assert.equal((html.match(/data-money/g) || []).length, 6);
  for (const id of inputIds) assert.ok(htmlIds.has(id));
  assert.doesNotMatch(html, /id="advogadoPct"|id="globalBaseDiscountRate"|data-global-rate/);
  assert.doesNotMatch(html, /id="parcelas"|id="scenarioQuick"|id="compareBody"/);
  assert.doesNotMatch(html, /investment|legacy-results|deságio somente sobre juros|comparação de cenários/i);
  assert.match(html, /Onde encontrar os seis números/);
  assert.match(html, /Mapa ilustrativo de localização/);
  assert.match(html, /Líquido Devido ao Reclamante/);
  assert.ok(htmlIds.has('exampleBtn'));
  const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(scripts, ['settlement-core.js', 'app.js']);
});

test('Interface mostra crédito bancário, FGTS e percentual do acordo fechado', () => {
  const { elements } = startApp();
  assert.equal(elements.requiredProgress.textContent, '6/6');
  assert.equal(elements.resultBank.textContent, 'R$ 70.560,00');
  assert.equal(elements.resultFGTS.textContent, 'R$ 8.000,00');
  assert.equal(elements.resultFGTSCorrected.textContent, 'R$ 8.000,00');
  assert.equal(elements.resultFGTSInterest.textContent, 'R$ 2.000,00');
  assert.equal(elements.resultFGTSOriginal.textContent, 'R$ 10.000,00');
  assert.equal(elements.resultFGTSDiscount.textContent, 'R$ 2.000,00');
  assert.equal(elements.resultFGTSAfter.textContent, 'R$ 8.000,00');
  assert.equal(elements.resultINSSOriginal.textContent, 'R$ 0,00');
  assert.equal(elements.resultINSS.textContent, 'R$ 0,00');
  assert.equal(elements.resultIRRFOriginal.textContent, 'R$ 5.000,00');
  assert.equal(elements.resultIRRF.textContent, 'R$ 4.000,00');
  assert.match(elements.memory.innerHTML, /INSS — cota do reclamante após deságio/);
  assert.match(html, /Base do acordo: cálculo original Blanco/);
  assert.match(html, /sem recalcular o FGTS, alterar incidências ou acrescentar reflexos/);
  assert.doesNotMatch(html, /peça a revisão do cálculo|planilha revisada/);
  assert.equal(elements.resultTotal.textContent, 'R$ 78.560,00');
  assert.equal(elements.resultPercent.textContent, '65,47%');
  assert.equal(elements.resultFee.textContent, 'R$ 13.440,00');
  assert.equal(elements.resultFeeFGTS.textContent, 'R$ 1.120,00');
  assert.equal(elements.resultPercentGross.textContent, '68,80%');
  assert.match(elements.memory.innerHTML, /14%/);
  assert.match(elements.validation.className, /success/);
});

test('Ao alterar um dado individual, os resultados são atualizados', () => {
  const { elements } = startApp();
  elements.valorCorrigido.value = '120.000,00';
  elements.liquidoOriginal.value = '125.000,00';
  elements.valorCorrigido.emit('input');
  assert.equal(elements.resultGross.textContent, 'R$ 140.000,00');
  assert.equal(elements.resultDiscount.textContent, 'R$ 28.000,00');
  assert.match(elements.validation.className, /success/);
});

test('Campo inválido apaga os resultados antigos e exibe o erro', () => {
  const { elements } = startApp();
  elements.fgtsCorrigido.value = '200.000,00';
  elements.fgtsCorrigido.emit('input');
  assert.match(elements.validation.className, /warning/);
  assert.equal(elements.resultBank.textContent, '—');
  assert.equal(elements.resultFGTS.textContent, '—');
  assert.equal(elements.resultFGTSOriginal.textContent, '—');
  assert.equal(elements.resultFGTSAfter.textContent, '—');
  assert.equal(elements.resultPercent.textContent, '—');
});

test('Botões de imprimir e limpar funcionam', () => {
  const { elements, printed } = startApp();
  elements.printBtn.emit('click');
  assert.equal(printed(), 1);
  elements.clearBtn.emit('click');
  assert.equal(elements.requiredProgress.textContent, '0/6');
  assert.equal(elements.resultBank.textContent, '—');
  assert.equal(elements.valorCorrigido.value, '');
  assert.equal(elements.valorCorrigido.focused, true);
  assert.match(elements.validation.className, /neutral/);
});

test('Formatação brasileira é aplicada após sair de um campo válido', () => {
  const { elements } = startApp();
  elements.juros.value = '20000';
  elements.juros.emit('blur');
  assert.equal(elements.juros.value, '20.000,00');
});

test('Exemplo fictício pode ser preenchido com um clique, sem expor cálculo individual', () => {
  const { elements } = startApp();
  elements.clearBtn.emit('click');
  elements.exampleBtn.emit('click');
  assert.equal(elements.requiredProgress.textContent, '6/6');
  assert.equal(elements.valorCorrigido.value, '100.000,00');
  assert.equal(elements.resultBank.textContent, 'R$\u00a070.560,00');
  assert.match(elements.validation.textContent, /Exemplo fictício/);
  elements.valorCorrigido.value = '110.000,00';
  elements.liquidoOriginal.value = '115.000,00';
  elements.valorCorrigido.emit('input');
  assert.doesNotMatch(elements.validation.textContent, /Exemplo fictício/);
});

test('Entrada monetária com agrupamento incorreto não é aceita', () => {
  const { elements } = startApp();
  elements.juros.value = '12.34.56';
  elements.juros.emit('input');
  assert.match(elements.validation.className, /warning/);
  assert.equal(elements.resultBank.textContent, '—');
});


test('INSS não nulo é discriminado sem duplicar os descontos', () => {
  const { elements } = startApp();
  elements.inssOriginal.value = '1.000,00';
  elements.inssOriginal.emit('input');
  assert.equal(elements.resultINSS.textContent, 'R$\u00a0800,00');
  assert.equal(elements.resultIRRF.textContent, 'R$\u00a03.200,00');
  assert.equal(elements.resultBank.textContent, 'R$\u00a070.560,00');
  elements.inssOriginal.value = '6.000,00';
  elements.inssOriginal.emit('input');
  assert.match(elements.validation.className, /warning/);
  assert.equal(elements.resultINSS.textContent, '—');
});


test('Pagamento separado aos patronos não altera o líquido do reclamante', () => {
  const { elements } = startApp();
  assert.equal(elements.resultFeeDirect.textContent, 'R$\u00a013.440,00');
  assert.equal(elements.resultSucumbencia.textContent, 'Não informado');
  assert.equal(elements.resultPatronos.textContent, 'Não informado');
  elements.sucumbenciaAcordo.value = '18.000,00';
  elements.sucumbenciaAcordo.emit('input');
  assert.equal(elements.resultSucumbencia.textContent, 'R$\u00a018.000,00');
  assert.equal(elements.resultPatronos.textContent, 'R$\u00a031.440,00');
  assert.equal(elements.resultBank.textContent, 'R$\u00a070.560,00');
  assert.equal(elements.resultFGTS.textContent, 'R$\u00a08.000,00');
  assert.equal(elements.resultTotal.textContent, 'R$\u00a078.560,00');
  elements.sucumbenciaAcordo.value = 'inválido';
  elements.sucumbenciaAcordo.emit('input');
  assert.match(elements.patronosValidation.textContent, /Confira/);
  assert.equal(elements.resultBank.textContent, 'R$\u00a070.560,00');
  assert.equal(elements.resultPatronos.textContent, 'Não informado');
  elements.clearBtn.emit('click');
  assert.equal(elements.sucumbenciaAcordo.value, '');
  assert.equal(elements.resultPatronos.textContent, '—');
});
