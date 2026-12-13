(function(){
  var C = window.PASSINHOS_CONFIG || {};
  var ligada = !!(C.RESPONSAVEL && C.EMAIL && C.SUPABASE_URL && C.SUPABASE_ANON);
  var dlg = document.getElementById('aviso'); if (!dlg) return;
  var fechada = document.getElementById('listaFechada'), form = document.getElementById('listaForm'), ok = document.getElementById('listaOk');
  if (!ligada) document.querySelectorAll('[data-lista]').forEach(function(b){ b.textContent = b.classList.contains('peq') ? 'Em breve' : 'As inscrições abrem em poucos dias'; });
  function mostra(qual){ fechada.hidden = qual !== 'fechada'; form.hidden = qual !== 'form'; ok.hidden = qual !== 'ok'; }
  function origem(){ var u = new URLSearchParams(location.search).get('utm_source'); return (u || 'site').slice(0, 60); }
  var nome = document.getElementById('lfNome'), contato = document.getElementById('lfContato'), aceite = document.getElementById('lfOk');
  var erro = document.getElementById('lfErro'), enviar = document.getElementById('lfEnviar'), rot = document.getElementById('lfContatoRot');
  function tipo(){ var r = form.querySelector('input[name=tipo]:checked'); return r ? r.value : 'whatsapp'; }
  form.querySelectorAll('input[name=tipo]').forEach(function(r){ r.addEventListener('change', function(){
    if (tipo() === 'email') { rot.textContent = 'Seu e-mail'; contato.inputMode = 'email'; contato.type = 'email'; contato.autocomplete = 'email'; contato.placeholder = 'voce@email.com'; }
    else { rot.textContent = 'Seu WhatsApp com DDD'; contato.inputMode = 'tel'; contato.type = 'text'; contato.autocomplete = 'tel'; contato.placeholder = '(14) 99999-9999'; }
  }); });
  document.getElementById('lfFechar').addEventListener('click', function(){ dlg.close(); });
  form.addEventListener('submit', function(ev){
    ev.preventDefault(); erro.textContent = '';
    var n = nome.value.trim(), c = contato.value.trim(), t = tipo();
    if (n.length < 2 || n.length > 80) { erro.textContent = 'Escreva seu nome (de 2 a 80 letras).'; nome.focus(); return; }
    if (t === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)) { erro.textContent = 'Confira o e-mail.'; contato.focus(); return; }
    if (t === 'whatsapp' && c.replace(/\D/g, '').length < 10) { erro.textContent = 'Confira o WhatsApp com DDD.'; contato.focus(); return; }
    if (c.length < 6 || c.length > 120) { erro.textContent = 'Confira o contato.'; contato.focus(); return; }
    if (!aceite.checked) { erro.textContent = 'Para guardar seu lugar, marque que aceita receber o aviso.'; return; }
    enviar.disabled = true; enviar.textContent = 'Guardando...';
    fetch(C.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/passinhos_lista_espera', {
      method: 'POST',
      headers: { apikey: C.SUPABASE_ANON, Authorization: 'Bearer ' + C.SUPABASE_ANON, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ nome: n, contato: c, tipo_contato: t, consentimento: true, origem: origem() })
    }).then(function(r){
      if (!r.ok) throw new Error('status ' + r.status);
      mostra('ok');
    }).catch(function(){
      erro.textContent = 'Não consegui guardar agora. Confira a internet e tente de novo.';
    }).then(function(){ enviar.disabled = false; enviar.textContent = 'Quero entrar na lista'; });
  });
  window.ListaEspera = { ligada: ligada, abre: function(){ mostra(ligada ? 'form' : 'fechada'); if (dlg.showModal) dlg.showModal(); if (ligada) setTimeout(function(){ nome.focus(); }, 50); } };
})();
