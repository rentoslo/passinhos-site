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
  // Bolinha girando no botão enquanto o pagamento abre (o sistema leva alguns segundos para criar a cobrança).
  // Só um toque vale: o segundo criaria outra cobrança. Voltando pela seta do aparelho, o botão volta ao normal.
  var indo = null, espera = 0;
  var roda = document.createElement('style');
  roda.textContent = '.roda{display:inline-block;width:1.05em;height:1.05em;border:.18em solid currentColor;border-right-color:transparent;border-radius:50%;vertical-align:-.15em;animation:roda .7s linear infinite}.roda+span{margin-left:.55em}@keyframes roda{to{transform:rotate(360deg)}}[data-comprar][aria-busy=true]{cursor:progress;opacity:.92}';
  document.head.appendChild(roda);
  function gira(b){
    indo = { botao: b, texto: b.innerHTML };
    b.style.minWidth = b.offsetWidth + 'px'; b.setAttribute('aria-busy', 'true');
    b.innerHTML = '<i class="roda" aria-hidden="true"></i>' + (b.classList.contains('peq') ? '' : '<span>Abrindo o pagamento</span>');
    b.setAttribute('aria-label', 'Abrindo o pagamento');
    espera = setTimeout(solta, 30000);
  }
  function solta(){
    clearTimeout(espera); if (!indo) return;
    var b = indo.botao; b.innerHTML = indo.texto; b.style.minWidth = ''; b.removeAttribute('aria-busy'); b.removeAttribute('aria-label'); indo = null;
  }
  window.addEventListener('pageshow', solta);

  document.querySelectorAll('[data-comprar]').forEach(function(b){
    if (!url) { b.textContent = b.classList.contains('peq') ? 'Em breve' : 'A compra abre em poucos dias'; }
    b.addEventListener('click', function(ev){
      ev.stopImmediatePropagation();
      if (url) { etapa(); return; }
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
    var velha = document.querySelector('.faixa-cupom'); if (velha) velha.remove();
    var faixa = document.createElement('div');
    faixa.className = 'faixa-cupom'; faixa.setAttribute('role', 'status');
    faixa.textContent = 'Cupom ' + cupom.codigo + (cupom.nome ? ', indicação de ' + cupom.nome : '') + ': R$ ' + inteiro(cupom.desconto) + ' de desconto';
    if (!document.getElementById('faixa-cupom-css')) { var st = document.createElement('style'); st.id = 'faixa-cupom-css';
    st.textContent = '.faixa-cupom{background:#4F7F45;color:#fff;text-align:center;font:700 15px/1.3 system-ui,sans-serif;padding:9px 14px}';
    document.head.appendChild(st); }
    document.body.insertBefore(faixa, document.body.firstChild);
  }

  // Aplica um cupom (do link, guardado ou digitado). Devolve uma promessa com 'ok', 'invalido' ou 'erro'.
  function aplica(codigo, guardar){
    return fetch(conferir + (conferir.indexOf('?') < 0 ? '?' : '&') + 'cupom=' + encodeURIComponent(codigo), { cache: 'no-store' }).then(function(r){ return r.json(); }).then(function(c){
      if (!c || c.erro) return 'erro';
      if (c.valido !== true) { try { var g = JSON.parse(localStorage.getItem('passinhos-cupom') || 'null'); if (g && g.codigo === codigo) localStorage.removeItem('passinhos-cupom'); } catch (e) {} return 'invalido'; }
      var novo = { codigo: codigo, nome: String(c.nome || '').split(' ')[0], desconto: +c.desconto || 0 };
      if (!(novo.desconto > 0 && novo.desconto < PRECO)) return 'invalido';
      cupom = novo;
      if (guardar) { try { localStorage.setItem('passinhos-cupom', JSON.stringify({ codigo: codigo, ate: Date.now() + 30 * 864e5 })); } catch (e) {} }
      mostra(); if (caixa) resumo();
      document.querySelectorAll('.cupom-campo').forEach(function(el){ el.hidden = true; });
      return 'ok';
    }).catch(function(){ return 'erro'; });
  }

  // Etapa antes do pagamento (22/12/2026): a tela de pagamento é do Asaas e não tem campo de cupom. Quem não viu o
  // "Tenho um cupom" da página pagava o preço cheio e a venda não contava para quem indicou. Todo botão de compra
  // abre esta caixa: o preço, o campo do cupom à vista e o botão que leva ao pagamento.
  var caixa = null, el = {};
  function monta(){
    var st = document.createElement('style');
    st.textContent = '#etapa-compra{border:0;border-radius:20px;padding:24px 22px;width:min(92vw,400px);box-sizing:border-box;background:#FFFDF7;color:#2B2A33;font:600 16px/1.45 system-ui,sans-serif;text-align:left}#etapa-compra::backdrop{background:rgba(30,22,10,.6)}#etapa-compra h2{margin:0 0 8px;padding:0;text-align:left;font:900 23px/1.2 Grandstander,system-ui,sans-serif}#etapa-compra p{margin:0;padding:0;text-align:left}#etapa-compra form{margin:0;padding:0}#etapa-compra label{display:block;margin:18px 0 6px;font-weight:800}#etapa-compra .cp-linha{display:flex;gap:8px}#etapa-compra input{flex:1;min-width:0;box-sizing:border-box;font:700 18px system-ui,sans-serif;text-transform:uppercase;letter-spacing:.06em;padding:12px;border:2px solid #B9AE95;border-radius:10px;background:#fff;color:#222}#etapa-compra .cp-aplicar{font:800 15px system-ui,sans-serif;padding:0 16px;border:2px solid #4F7F45;border-radius:10px;background:#fff;color:#4F7F45;cursor:pointer}#etapa-compra .cp-msg{margin-top:8px;min-height:1.4em;font-size:15px;color:#3C6B33}#etapa-compra .cp-msg.ruim{color:#B3261E}#etapa-compra .cp-ir{display:block;width:100%;box-sizing:border-box;margin:12px 0 0;padding:15px;border:0;border-radius:14px;background:#EDB13B;box-shadow:0 4px 0 #B8801E;color:#2B2A33;font:900 18px Grandstander,system-ui,sans-serif;cursor:pointer}#etapa-compra .cp-voltar{display:block;margin:14px auto 0;border:0;background:none;color:#6E685D;text-decoration:underline;font:600 15px system-ui,sans-serif;cursor:pointer;padding:8px}';
    document.head.appendChild(st);
    caixa = document.createElement('dialog'); caixa.id = 'etapa-compra'; caixa.setAttribute('aria-labelledby', 'etapa-titulo');
    caixa.innerHTML = '<h2 id="etapa-titulo">Antes de pagar</h2><p class="cp-preco"></p>' +
      (conferir ? '<form novalidate><label for="etapa-cupom">Tem um cupom?</label><div class="cp-linha"><input id="etapa-cupom" type="text" autocomplete="off" autocapitalize="characters" maxlength="30" placeholder="Digite aqui"><button type="submit" class="cp-aplicar">Aplicar</button></div><p class="cp-msg" role="status"></p></form>' : '') +
      '<button type="button" class="cp-ir" data-comprar-ir>Ir para o pagamento</button><button type="button" class="cp-voltar">Voltar</button>';
    document.body.appendChild(caixa);
    el = { preco: caixa.querySelector('.cp-preco'), form: caixa.querySelector('form'), inp: caixa.querySelector('input'), msg: caixa.querySelector('.cp-msg'), ir: caixa.querySelector('.cp-ir') };
    caixa.querySelector('.cp-voltar').addEventListener('click', function(){ solta(); caixa.close(); });
    if (el.form) el.form.addEventListener('submit', function(ev){ ev.preventDefault(); confere(); });
    el.ir.addEventListener('click', function(){
      if (indo) return;
      var c = el.inp ? limpa(el.inp.value) : '';
      // digitou o cupom e tocou direto em pagar: confere antes, para não perder o desconto
      if (c && (!cupom || cupom.codigo !== c)) { confere().then(function(r){ if (r === 'ok') paga(); }); return; }
      paga();
    });
  }
  function paga(){ if (indo) return; gira(el.ir); window.location.href = destino(); }
  function resumo(){
    var total = PRECO - (cupom ? cupom.desconto : 0);
    el.preco.innerHTML = '1 ano de Passinhos: <b>R$ ' + inteiro(total) + '</b> à vista ou 12x de R$ ' + reais(total / PARCELAS) + '.';
    if (cupom && el.inp) { el.inp.value = cupom.codigo; el.msg.className = 'cp-msg'; el.msg.textContent = 'Cupom ' + cupom.codigo + ' aplicado: R$ ' + inteiro(cupom.desconto) + ' de desconto.'; }
  }
  function confere(){
    var c = limpa(el.inp.value); el.inp.value = c; el.msg.className = 'cp-msg';
    if (c.length < 3) { el.msg.className = 'cp-msg ruim'; el.msg.textContent = 'Digite o código do cupom.'; return Promise.resolve('invalido'); }
    el.msg.textContent = 'Conferindo...';
    return aplica(c, true).then(function(r){
      if (r !== 'ok') { el.msg.className = 'cp-msg ruim'; el.msg.textContent = r === 'invalido' ? 'Esse cupom não existe ou não está valendo. Corrija ou apague para seguir.' : 'Não consegui conferir agora. Tente de novo, ou apague o cupom para seguir.'; }
      return r;
    });
  }
  function etapa(){
    if (!caixa) monta();
    if (!caixa.showModal) { window.location.href = destino(); return; }
    resumo(); caixa.showModal(); el.ir.focus();
  }

  // Campo "Tenho um cupom" ao lado dos botões grandes de compra (a pessoa que ouviu o cupom e não veio pelo link).
  if (conferir) {
    var est = document.createElement('style');
    est.textContent = '.cupom-campo{margin:12px 0 0;font:600 15px/1.4 system-ui,sans-serif}.cupom-campo summary{cursor:pointer;text-decoration:underline;padding:6px 0}.cupom-campo form{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.cupom-campo input{flex:1 1 150px;min-width:0;font:700 17px system-ui,sans-serif;text-transform:uppercase;letter-spacing:.06em;padding:11px 12px;border:2px solid #B9AE95;border-radius:10px;background:#fff;color:#222}.cupom-campo button{font:800 15px system-ui,sans-serif;padding:11px 18px;border:0;border-radius:10px;background:#4F7F45;color:#fff;cursor:pointer}.cupom-campo button[disabled]{opacity:.6}.cupom-campo .cupom-msg{flex:1 0 100%;margin:0;font-weight:600}.cupom-campo .cupom-msg.ruim{color:#B3261E}';
    document.head.appendChild(est);
    document.querySelectorAll('[data-comprar]:not(.peq)').forEach(function(b){
      var d = document.createElement('details'); d.className = 'cupom-campo';
      d.innerHTML = '<summary>Tenho um cupom</summary><form novalidate><input type="text" inputmode="text" autocomplete="off" autocapitalize="characters" maxlength="30" placeholder="Digite o cupom" aria-label="Código do cupom"><button type="submit">Aplicar</button><p class="cupom-msg" role="status"></p></form>';
      b.insertAdjacentElement('afterend', d);
      var f = d.querySelector('form'), inp = d.querySelector('input'), btn = d.querySelector('button'), msg = d.querySelector('.cupom-msg');
      f.addEventListener('submit', function(ev){
        ev.preventDefault();
        var c = limpa(inp.value); inp.value = c;
        msg.className = 'cupom-msg';
        if (c.length < 3) { msg.className = 'cupom-msg ruim'; msg.textContent = 'Digite o código do cupom.'; return; }
        btn.disabled = true; msg.textContent = 'Conferindo...';
        aplica(c, true).then(function(r){
          btn.disabled = false;
          if (r === 'ok') { msg.textContent = ''; return; }
          msg.className = 'cupom-msg ruim';
          msg.textContent = r === 'invalido' ? 'Esse cupom não existe ou não está valendo. Confira as letras e números.' : 'Não consegui conferir agora. Tente de novo em instantes.';
        });
      });
    });
  }

  var q = new URLSearchParams(location.search), pedido = limpa(q.get('cupom') || q.get('c'));
  var guardado = null;
  try { guardado = JSON.parse(localStorage.getItem('passinhos-cupom') || 'null'); } catch (e) {}
  if (guardado && guardado.ate < Date.now()) { guardado = null; try { localStorage.removeItem('passinhos-cupom'); } catch (e) {} }
  var codigo = pedido || (guardado && guardado.codigo);
  if (!codigo || !conferir) return;
  aplica(codigo, !!pedido);
})();
