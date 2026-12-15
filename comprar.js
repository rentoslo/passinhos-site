// Compra direta e cupom das parceiras.
// O link de pagamento mora em config.js (COMPRAR_URL). Vazio = os botões avisam que a compra abre em poucos dias.
// Cupom: o link da parceira traz ?cupom=MARIA10 (ou /c/MARIA10, que o 404.html encaminha). A página pergunta ao
// sistema de pagamento (CUPOM_URL, a mesma lista que cobra) se o cupom vale; se valer, mostra o desconto, guarda o
// cupom 30 dias neste aparelho e o manda junto para o pagamento (?cupom=MARIA10). Lista de cupons, só lá.
// Resposta esperada de CUPOM_URL?cupom=X: {"valido":true,"codigo":"MARIA10","nome":"Maria","desconto":10}
(function(){
  var C = window.PASSINHOS_CONFIG || {};
  var url = (C.COMPRAR_URL || '').trim(), conferir = (C.CUPOM_URL || '').trim();
  var PRECO = C.PRECO || 127, PARCELAS = 12;
  var dlg = document.getElementById('aviso');
  var cupom = null;
  var reais = function(v){ return v.toFixed(2).replace('.', ','); };
  var inteiro = function(v){ return Math.round(v * 100) % 100 ? reais(v) : String(Math.round(v)); };
  var limpa = function(c){ return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20); };

  function destino(){
    if (!url) return '';
    var q = [];
    if (cupom) q.push('cupom=' + encodeURIComponent(cupom.codigo));
    if (window.PASSINHOS_VISITANTE) q.push('v=' + window.PASSINHOS_VISITANTE);
    return q.length ? url + (url.indexOf('?') < 0 ? '?' : '&') + q.join('&') : url;
  }
  document.querySelectorAll('[data-comprar]').forEach(function(b){
    if (!url) { b.textContent = b.classList.contains('peq') ? 'Em breve' : 'A compra abre em poucos dias'; }
    b.addEventListener('click', function(ev){
      ev.stopImmediatePropagation();
      if (url) { window.location.href = destino(); return; }
      if (dlg && dlg.showModal) dlg.showModal();
    }, true);
  });

  function mostra(){
    var total = PRECO - cupom.desconto, parc = reais(total / PARCELAS);
    var t = document.querySelector('[data-preco="topo"]');
    if (t) t.innerHTML = '<b>12x de R$ ' + parc + '</b> sem juros, ou R$ ' + inteiro(total) + ' à vista, por 1 ano. Com o cupom ' + cupom.codigo + '.';
    var p = document.querySelector('[data-preco="parcela"]');
    if (p) p.textContent = 'R$ ' + parc;
    var to = document.querySelector('[data-preco="total"]');
    if (to) to.innerHTML = 'ou R$ ' + inteiro(total) + ' à vista<span>de R$ ' + inteiro(PRECO) + ', com o cupom ' + cupom.codigo + '. 1 ano de acesso, no cartão ou no Pix</span>';
    var faixa = document.createElement('div');
    faixa.className = 'faixa-cupom'; faixa.setAttribute('role', 'status');
    faixa.textContent = 'Cupom ' + cupom.codigo + (cupom.nome ? ', indicação de ' + cupom.nome : '') + ': R$ ' + inteiro(cupom.desconto) + ' de desconto';
    var st = document.createElement('style');
    st.textContent = '.faixa-cupom{background:#4F7F45;color:#fff;text-align:center;font:700 15px/1.3 system-ui,sans-serif;padding:9px 14px}';
    document.head.appendChild(st);
    document.body.insertBefore(faixa, document.body.firstChild);
  }

  var q = new URLSearchParams(location.search), pedido = limpa(q.get('cupom') || q.get('c'));
  var guardado = null;
  try { guardado = JSON.parse(localStorage.getItem('passinhos-cupom') || 'null'); } catch (e) {}
  if (guardado && guardado.ate < Date.now()) { guardado = null; try { localStorage.removeItem('passinhos-cupom'); } catch (e) {} }
  var codigo = pedido || (guardado && guardado.codigo);
  if (!codigo || !conferir) return;
  fetch(conferir + (conferir.indexOf('?') < 0 ? '?' : '&') + 'cupom=' + encodeURIComponent(codigo), { cache: 'no-store' }).then(function(r){ return r.json(); }).then(function(c){
    if (!c || c.valido !== true) { try { if (guardado && guardado.codigo === codigo) localStorage.removeItem('passinhos-cupom'); } catch (e) {} return; }
    cupom = { codigo: codigo, nome: String(c.nome || '').split(' ')[0], desconto: +c.desconto || 0 };
    if (!(cupom.desconto > 0 && cupom.desconto < PRECO)) { cupom = null; return; }
    if (pedido) { try { localStorage.setItem('passinhos-cupom', JSON.stringify({ codigo: codigo, ate: Date.now() + 30 * 864e5 })); } catch (e) {} }
    mostra();
  }).catch(function(){});
})();
