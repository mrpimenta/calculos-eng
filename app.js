'use strict';

(() => {
  const ids = ['valorCorrigido', 'juros', 'fgtsCorrigido', 'fgtsJuros', 'liquidoOriginal', 'inssOriginal'];
  // Valores inventados: nunca incorporar dados de cálculos individuais ao repositório público.
  const EXEMPLO_FICTICIO = Object.freeze({
    valorCorrigido: 100000, juros: 20000,
    fgtsCorrigido: 8000, fgtsJuros: 2000,
    liquidoOriginal: 105000, inssOriginal: 0
  });
  let usandoExemplo = false;
  const $ = (id) => document.getElementById(id);
  const money = (value) => new Intl.NumberFormat('pt-BR', {
    style: 'currency', currency: 'BRL'
  }).format(value);
  const formatInput = (value) => new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2, maximumFractionDigits: 2
  }).format(value);
  const percent = (value) => new Intl.NumberFormat('pt-BR', {
    style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2
  }).format(value);

  const outputIds = [
    'resultBank', 'resultFGTS', 'resultTotal', 'resultPercent',
    'resultGross', 'resultDiscount', 'resultGrossAfter',
    'resultFGTSCorrected', 'resultFGTSInterest', 'resultFGTSOriginal',
    'resultFGTSDiscount', 'resultFGTSAfter',
    'resultFeeBase', 'resultFee', 'resultFeeFGTS', 'resultFeeDirect',
    'resultSucumbencia', 'resultPatronos',
    'resultDirectBeforeFee', 'resultTaxEstimate', 'resultPercentGross',
    'resultINSSOriginal', 'resultIRRFOriginal', 'resultINSS', 'resultIRRF'
  ];

  function parseBR(value) {
    const s = String(value).trim().replace(/^R\$\s*/, '').replace(/\s/g, '');
    if (!s) {
      throw new RangeError('Informe um valor em reais (por exemplo: 1.234,56).');
    }
    let n;
    if (/^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(s)) {
      n = Number(s.replace(/\./g, '').replace(',', '.'));
    } else if (/^\d+(?:,\d{1,2})?$/.test(s)) {
      n = Number(s.replace(',', '.'));
    } else if (/^\d+\.\d{1,2}$/.test(s)) {
      n = Number(s); // Aceita 1234.56 digitado sem separador de milhar.
    } else {
      throw new RangeError('Formato inválido. Use 1234,56 ou 1.234,56.');
    }

    if (!Number.isFinite(n) || n < 0) {
      throw new RangeError('Confira os valores monetários informados.');
    }
    return n;
  }

  function filledCount() {
    return ids.filter((id) => $(id).value.trim() !== '').length;
  }

  function clearResults() {
    outputIds.forEach((id) => { $(id).textContent = '—'; });
    $('balanceWarning').textContent = '';
    $('patronosValidation').textContent = '';
    $('memory').innerHTML =
      '<p class="memory-empty">Preencha os seis valores para visualizar a memória.</p>';
  }

  function renderMemory(r, sucumbencia, patronos, contratualDireto) {
    const rows = [
      ['Crédito bruto original (verbas + FGTS)', r.brutoOriginal],
      ['FGTS original (valor corrigido + juros)', r.fgtsOriginal],
      ['Deságio sobre o FGTS — 20%', -r.desagioFGTS],
      ['Líquido direto original do Blanco', r.liquidoOriginal],
      ['INSS original — cota do reclamante', r.inssOriginal],
      ['IRRF original (apurado pela diferença)', r.irrfOriginal],
      ['Descontos já considerados no Blanco', r.descontosOriginais],
      ['Deságio global da APS — 20%', -r.desagioGlobal],
      ['Crédito bruto remanescente após o deságio', r.brutoAposDesagio],
      ['Verbas brutas remanescentes sem FGTS', r.verbasBrutasAposDesagio],
      ['FGTS destinado à conta vinculada após deságio', r.fgtsVinculado],
      ['Líquido direto antes dos honorários (estimado)', r.liquidoAntesHonorarios],
      ['INSS — cota do reclamante após deságio', -r.inssAposDesagio],
      ['IRRF — imposto retido na fonte após deságio', -r.irrfAposDesagio],
      ['Descontos originais proporcionalizados (sem recalcular IR/INSS)', r.descontosProporcionais],
      ['Base dos honorários (verbas + FGTS após deságio)', r.baseHonorarios],
      ['Honorários sobre as verbas', -r.honorariosSobreVerbas],
      ['Honorários sobre o FGTS, abatidos do crédito direto', -r.honorariosSobreFGTS],
      ['Honorários contratuais totais — 14%', -r.honorariosTotais],
      ['Depósito estimado na conta bancária, à vista', r.naConta],
      ['FGTS na conta vinculada', r.fgtsVinculado],
      ['Total econômico líquido (bancário + FGTS)', r.totalEconomico],
      ['Honorários contratuais destinados aos patronos (já descontados)', contratualDireto]
    ];
    if (sucumbencia !== null) {
      rows.push(['Sucumbência a cargo da APS (valor confirmado informado)', sucumbencia]);
      rows.push(['Total destinado aos patronos (não integra o líquido do reclamante)', patronos]);
    }
    $('memory').innerHTML = rows.map(([label, amount]) =>
      '<div class="memory-item"><span>' + label + '</span><strong>' +
      money(amount === 0 ? 0 : amount) + '</strong></div>'
    ).join('');
  }

  function render() {
    const count = filledCount();
    $('requiredProgress').textContent = count + '/6';
    const validation = $('validation');
    if (count < ids.length) {
      clearResults();
      validation.className = 'validation validation--neutral';
      validation.textContent = 'Faltam ' + (ids.length - count) +
        ((ids.length - count) === 1 ? ' campo.' : ' campos.') +
        ' Complete os seis valores do Blanco.';
      return;
    }

    try {
      const base = {};
      ids.forEach((id) => { base[id] = parseBR($(id).value); });
      const r = window.CalculosEngCalc.calcularAcordo(base);
      // Não presumir deságio nem calcular sucumbência a partir do crédito do empregado.
      // O valor opcional é transcrito do acordo e não altera os cálculos do reclamante.
      const contratualDireto = (Math.round(r.honorariosTotais * 100) - Math.round(r.honorariosPendentes * 100)) / 100;
      let sucumbencia = null;
      let patronos = null;
      $('patronosValidation').textContent = '';
      if ($('sucumbenciaAcordo').value.trim()) {
        try {
          const centavos = Math.round(parseBR($('sucumbenciaAcordo').value) * 100);
          const totalCentavos = Math.round(contratualDireto * 100) + centavos;
          if (!Number.isSafeInteger(centavos) || !Number.isSafeInteger(totalCentavos)) {
            throw new RangeError('Valor fora do limite de precisão.');
          }
          sucumbencia = centavos / 100;
          patronos = totalCentavos / 100;
        } catch (error) {
          $('patronosValidation').textContent = 'Confira o valor opcional: ' + error.message;
        }
      }
      const values = {
        resultBank: money(r.naConta),
        resultFGTS: money(r.fgtsVinculado),
        resultTotal: money(r.totalEconomico),
        resultPercent: percent(r.percentualTotal),
        resultGross: money(r.brutoOriginal),
        resultFGTSCorrected: money(base.fgtsCorrigido),
        resultFGTSInterest: money(base.fgtsJuros),
        resultFGTSOriginal: money(r.fgtsOriginal),
        resultFGTSDiscount: money(r.desagioFGTS),
        resultFGTSAfter: money(r.fgtsVinculado),
        resultDiscount: money(r.desagioGlobal),
        resultGrossAfter: money(r.brutoAposDesagio),
        resultFeeBase: money(r.baseHonorarios),
        resultFee: money(r.honorariosTotais),
        resultFeeDirect: money(contratualDireto),
        resultSucumbencia: sucumbencia === null ? 'Não informado' : money(sucumbencia),
        resultPatronos: patronos === null ? 'Não informado' : money(patronos),
        resultFeeFGTS: money(r.honorariosSobreFGTS),
        resultDirectBeforeFee: money(r.liquidoAntesHonorarios),
        resultTaxEstimate: money(r.descontosProporcionais),
        resultINSSOriginal: money(r.inssOriginal),
        resultIRRFOriginal: money(r.irrfOriginal),
        resultINSS: money(r.inssAposDesagio),
        resultIRRF: money(r.irrfAposDesagio),
        resultPercentGross: percent(r.percentualTeorico)
      };
      Object.entries(values).forEach(([id, value]) => {
        $(id).textContent = value;
      });
      $('balanceWarning').textContent = r.honorariosPendentes > 0
        ? 'Atenção: o crédito direto não cobre todos os honorários. Saldo a quitar: ' +
          money(r.honorariosPendentes) + '. O total econômico já considera esse valor.'
        : '';

      validation.className = 'validation validation--success';
      validation.textContent = usandoExemplo
        ? 'Exemplo fictício: substitua os seis números pelos valores da sua planilha Blanco para estimar o recebimento.'
        : 'Valores consistentes. Aplicados 20% de deságio global, 14% de honorários sobre verbas e FGTS e pagamento à vista.';
      renderMemory(r, sucumbencia, patronos, contratualDireto);
    } catch (error) {
      clearResults();
      validation.className = 'validation validation--warning';
      validation.textContent = 'Confira os seis valores: ' + error.message;
    }
  }

  [...ids, 'sucumbenciaAcordo'].forEach((id) => {
    const input = $(id);
    input.addEventListener('input', () => { usandoExemplo = false; render(); });
    input.addEventListener('change', () => { usandoExemplo = false; render(); });
    input.addEventListener('blur', () => {
      if (!input.value.trim()) return;
      try {
        input.value = formatInput(parseBR(input.value));
        render();
      } catch {
        // Mantém o texto digitado para que o usuário possa corrigi-lo.
      }
    });
  });

  $('exampleBtn').addEventListener('click', () => {
    ids.forEach((id) => { $(id).value = formatInput(EXEMPLO_FICTICIO[id]); });
    $('sucumbenciaAcordo').value = '';
    usandoExemplo = true;
    render();
  });

  $('clearBtn').addEventListener('click', () => {
    usandoExemplo = false;
    ids.forEach((id) => { $(id).value = ''; });
    $('sucumbenciaAcordo').value = '';
    render();
    $('valorCorrigido').focus();
  });
  $('printBtn').addEventListener('click', () => window.print());
  render();
})();
