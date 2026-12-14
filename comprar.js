// Compra direta. O link de pagamento mora em config.js (COMPRAR_URL).
// Enquanto ele estiver vazio, os botões avisam que a compra abre em poucos dias.
(function(){
  var C = window.PASSINHOS_CONFIG || {};
  var url = (C.COMPRAR_URL || '').trim();
  var dlg = document.getElementById('aviso');
  document.querySelectorAll('[data-comprar]').forEach(function(b){
    if (!url) { b.textContent = b.classList.contains('peq') ? 'Em breve' : 'A compra abre em poucos dias'; }
    b.addEventListener('click', function(ev){
      ev.stopImmediatePropagation();
      if (url) { window.location.href = url; return; }
      if (dlg && dlg.showModal) dlg.showModal();
    }, true);
  });
})();
