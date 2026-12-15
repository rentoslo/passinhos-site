// Visitas anônimas da página, para o painel do Passinhos. Anota: de onde a pessoa veio (cupom, Instagram...),
// até onde rolou (cada parte da página que apareceu), onde clicou e quanto tempo ficou.
// Sem nome, sem e-mail, sem endereço de internet: o visitante é um código aleatório guardado neste aparelho.
// Quem liga "não rastrear" no navegador não é anotado. Detalhes em privacidade.html.
(function(){
  var C = window.PASSINHOS_CONFIG || {};
  var DESTINO = (C.RASTRO_URL || '').trim();
  if (!DESTINO || navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || window.doNotTrack === '1') return;
  var ALFA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  function novoId(){ var r = new Uint8Array(16), s = ''; (window.crypto || window.msCrypto).getRandomValues(r); for (var i = 0; i < 16; i++) s += ALFA[r[i] % 62]; return s; }
  function guardado(area, chave){ try { var v = window[area].getItem(chave); if (!/^[A-Za-z0-9]{16}$/.test(v || '')) { v = novoId(); window[area].setItem(chave, v); } return v; } catch (e) { return novoId(); } }
  var visitante = guardado('localStorage', 'passinhos-v'), sessao = guardado('sessionStorage', 'passinhos-s');
  window.PASSINHOS_VISITANTE = visitante;
  var menor = Math.min(screen.width || innerWidth, screen.height || innerHeight);
  var aparelho = menor < 600 ? 'celular' : (menor < 900 && ('ontouchstart' in window)) ? 'tablet' : 'computador';
  var fila = [], inicio = Date.now(), visivel = 0, desde = document.visibilityState === 'visible' ? Date.now() : null, rolagem = 0;

  function envia(){
    if (!fila.length) return;
    var corpo = JSON.stringify({ v: visitante, s: sessao, a: aparelho, ev: fila.splice(0, 40) });
    try { if (navigator.sendBeacon && navigator.sendBeacon(DESTINO, new Blob([corpo], { type: 'text/plain' }))) return; } catch (e) {}
    try { fetch(DESTINO, { method: 'POST', body: corpo, keepalive: true, mode: 'no-cors', headers: { 'Content-Type': 'text/plain' } }); } catch (e) {}
  }
  function anota(ev){ fila.push(ev); if (fila.length >= 30) envia(); }
  setInterval(envia, 5000);

  // a chegada: de onde veio
  var q = new URLSearchParams(location.search), ref = '';
  try { if (document.referrer) { var h = new URL(document.referrer).host; if (h !== location.host) ref = h; } } catch (e) {}
  if (!ref && q.get('ref')) ref = q.get('ref');
  var cupom = q.get('cupom') || q.get('c') || '';
  if (!cupom) { try { var g = JSON.parse(localStorage.getItem('passinhos-cupom') || 'null'); if (g && g.ate > Date.now()) cupom = g.codigo; } catch (e) {} }
  anota({ t: 'visita', p: location.pathname, c: cupom, r: ref, us: q.get('utm_source') || '', um: q.get('utm_medium') || '', uc: q.get('utm_campaign') || '' });

  // até onde rolou: cada parte da página que apareceu na tela
  var nomeDe = function(el){ var b = el && el.closest('[data-bloco]'); return b ? b.getAttribute('data-bloco') + ' ' + (b.getAttribute('data-nome') || '') : ''; };
  if ('IntersectionObserver' in window) {
    var vistos = {};
    var io = new IntersectionObserver(function(es){ es.forEach(function(e){
      if (!e.isIntersecting) return; var id = e.target.getAttribute('data-bloco'); if (vistos[id]) return;
      vistos[id] = 1; io.unobserve(e.target); anota({ t: 'bloco', b: nomeDe(e.target) });
    }); }, { threshold: 0.3 });
    document.querySelectorAll('[data-bloco]').forEach(function(s){ io.observe(s); });
  }
  addEventListener('scroll', function(){ var d = document.documentElement, max = d.scrollHeight - innerHeight; if (max > 0) rolagem = Math.max(rolagem, Math.round(scrollY / max * 100)); }, { passive: true });

  // onde clicou, em palavras
  var TABLET = { historia: 'história', bolhas: 'bolhas', 'onde-noe': 'onde está? (Noé)', 'onde-criacao': 'onde está? (Criação)' };
  document.addEventListener('click', function(ev){
    var el = ev.target.closest && ev.target.closest('[data-rastro],[data-comprar],[data-abre],summary,a,button');
    if (!el) return;
    var bloco = nomeDe(el).replace(/^\S+ /, ''), txt = (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim();
    var l;
    if (el.hasAttribute('data-rastro')) l = el.getAttribute('data-rastro');
    else if (el.hasAttribute('data-comprar')) l = 'Comprar (' + (bloco || 'topo') + ')';
    else if (el.hasAttribute('data-abre')) l = 'Tablet: ' + (TABLET[el.getAttribute('data-abre')] || el.getAttribute('data-abre'));
    else if (el.tagName === 'SUMMARY') l = 'Pergunta: ' + txt;
    else if (el.tagName === 'A' && /^mailto:/.test(el.getAttribute('href') || '')) l = 'Contato por e-mail';
    else if (el.tagName === 'A' && /privacidade/.test(el.getAttribute('href') || '')) l = 'Política de privacidade';
    else l = (el.tagName === 'A' ? 'Link: ' : 'Botão: ') + txt;
    anota({ t: 'clique', l: l.slice(0, 80), b: bloco });
    // o clique que leva para fora (comprar, link externo) vai na hora, antes de a página trocar
    if (el.hasAttribute('data-comprar') || (el.tagName === 'A' && el.host && el.host !== location.host)) { if (desde) { visivel += Date.now() - desde; desde = Date.now(); } anota({ t: 'saida', sg: Math.round(visivel / 1000), ro: rolagem }); envia(); }
  }, true);

  // a saída: tempo com a página na tela e até onde rolou
  function sai(){
    if (desde) { visivel += Date.now() - desde; desde = null; }
    anota({ t: 'saida', sg: Math.round(visivel / 1000), ro: rolagem }); envia();
  }
  document.addEventListener('visibilitychange', function(){ if (document.visibilityState === 'hidden') sai(); else if (!desde) desde = Date.now(); });
  addEventListener('pagehide', function(){ if (desde) sai(); });
})();
