// COMPRAR_URL: o link de pagamento (Asaas). Vazio = os botões dizem que a compra abre em poucos dias.
// CUPOM_URL: onde a página confere o cupom da parceira (o mesmo sistema que cobra). Vazio = a página não mostra desconto.
// RASTRO_URL: para onde vão as visitas anônimas da página (painel do Passinhos). Vazio = não anota nada.
// RESPONSAVEL e EMAIL aparecem na política de privacidade. Nunca ponha chave secreta aqui.
window.PASSINHOS_CONFIG = {
  RESPONSAVEL: 'Renato Slobodticov',
  EMAIL: 'passinhospelabiblia@gmail.com',
  PRECO: 127,
  COMPRAR_URL: 'https://app.passinhospelabiblia.com.br/api/comprar',
  CUPOM_URL: 'https://app.passinhospelabiblia.com.br/api/cupom',
  RASTRO_URL: 'https://passinhos-admin-tau.vercel.app/api/evento'
};
