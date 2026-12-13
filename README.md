# Passinhos pela Bíblia: site público

Página de vendas (lista de espera) do Passinhos, publicada de graça pelo GitHub Pages em
https://rentoslo.github.io/passinhos-site/ até o domínio próprio (passinhospelabiblia.com.br) ficar pronto.

- `index.html`: a página de vendas v3, com o tablet de demonstração (a história da Criação e 2 joguinhos) rodando o app em `app/`.
- `privacidade.html`: a política de privacidade da lista de espera.
- `config.js`: liga a lista de espera.
- `lista.js`: o formulário (grava na tabela `passinhos_lista_espera` do Supabase, que só aceita inserir).
- `tools/montar.py`: refaz `index.html` e `app/` a partir das páginas do link pessoal (fonte de verdade). Rode depois de mudar a página lá.

## Como ligar a lista de espera

Preencha os 4 campos de `config.js` e publique: `RESPONSAVEL` (nome completo de quem cuida dos dados), `EMAIL`
(contato do Passinhos), `SUPABASE_URL` e `SUPABASE_ANON` (a chave pública **anon**, nunca a service role).
Enquanto algum estiver vazio, o formulário não aparece: os botões dizem "As inscrições abrem em poucos dias".

Antes de pôr a chave anon aqui, confira que ela não lê nenhuma tabela com dado (em 13/12/2026, a tabela
`agreements` do mesmo banco era legível com a anon).

## Domínio próprio

Quando o domínio for comprado: em Settings > Pages, ponha `passinhospelabiblia.com.br` em Custom domain e crie no
registro.br os apontamentos que o GitHub mostrar. Os caminhos do site são relativos, então funciona na raiz também.

A página está com `noindex` (não aparece no Google) até o lançamento.
