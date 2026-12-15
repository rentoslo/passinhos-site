"""Monta o site público do Passinhos a partir das páginas do link pessoal (fonte de verdade).

  python tools/montar.py [pasta-fonte]   (padrão: D:/tmp/hub-lanc, um clone do links-pessoais)
Copia a página de vendas v3 (index.html + img), o app de demonstração (app/) e troca todo caminho
absoluto /pages/... por caminho relativo, porque o site vive em /passinhos-site/ no GitHub Pages.
Não mexe em config.js, privacidade.html nem no formulário (moram só aqui).
"""
import os, re, shutil, sys
FONTE = sys.argv[1] if len(sys.argv) > 1 else 'D:/tmp/hub-lanc'
P = os.path.join(FONTE, 'pages')
AQUI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def copia(src, dst):
    if os.path.isdir(src):
        if os.path.exists(dst): shutil.rmtree(dst)
        shutil.copytree(src, dst)
    else:
        os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copy2(src, dst)

# página e imagens
copia(os.path.join(P, 'passinhos-venda-v3', 'img'), os.path.join(AQUI, 'img'))
for f in ['familia-real.webp', 'familia-papel.webp']:
    copia(os.path.join(P, 'passinhos-venda-v2', 'img', f), os.path.join(AQUI, 'img', f))
for f in ['logo-horizontal.svg', 'simbolo.svg']:
    copia(os.path.join(P, '2026-12-10-passinhos-v2', 'marca', f), os.path.join(AQUI, 'img', 'marca', f))
# app de demonstração (sem a abertura em vídeo: o tablet abre com abertura=0)
APP = os.path.join(AQUI, 'app')
for d in ['marca', 'icones', 'fam', 'cenas', 'musica', 'voz']:
    copia(os.path.join(P, 'passinhos-novo', d), os.path.join(APP, d))
lic = open(os.path.join(P, 'passinhos-novo', 'licao.html'), encoding='utf-8').read()
lic = lic.replace('/pages/passinhos-novo/', '')
lic = re.sub(r'<link rel="manifest"[^>]*>\s*', '', lic)
lic = lic.replace("if ('serviceWorker' in navigator && !DENTRO_DE_PAGINA)", "if (false)")
lic = lic.replace("function podeConvidar(){ if (EM_APP || DENTRO_DE_PAGINA) return false;", "function podeConvidar(){ return false; if (EM_APP || DENTRO_DE_PAGINA) return false;")
lic = lic.replace('<head>', '<head>\n<meta name="robots" content="noindex">', 1)
open(os.path.join(APP, 'licao.html'), 'w', encoding='utf-8').write(lic)

pag = open(os.path.join(P, 'passinhos-venda-v3', 'index.html'), encoding='utf-8').read()
troca = [('/pages/passinhos-venda-v3/img/', 'img/'), ('/pages/passinhos-venda-v2/img/', 'img/'),
         ('/pages/2026-12-10-passinhos-v2/marca/', 'img/marca/'), ('/pages/passinhos-novo/cenas/', 'app/cenas/'),
         ("'/pages/passinhos-novo/licao.html'", "'app/licao.html'")]
for a, b in troca: pag = pag.replace(a, b)
# ---- o que só existe no site público ----
pag = pag.replace('<head>', '<head>\n<meta name="robots" content="noindex">', 1)
pag = pag.replace('<nav><a href="#em-breve">Privacidade</a><a href="#em-breve">Termos de uso</a></nav>', '<nav><a href="mailto:passinhospelabiblia@gmail.com">Contato</a><a href="privacidade.html">Privacidade</a><a href="termos.html">Termos de uso</a></nav>')
# compra direta (14/12/2026): sem lista de espera; o link de pagamento vem de config.js (COMPRAR_URL)
pag = pag.replace('A compra abre em poucos dias. Por enquanto, nenhum dado é coletado aqui.', 'A compra abre em poucos dias. Volte logo: a primeira história continua de graça no tablet desta página.')
pag = pag.replace('</body>', '<script src="config.js"></script>' + chr(10) + '<script src="rastro.js"></script>' + chr(10) + '<script src="comprar.js"></script>' + chr(10) + '</body>', 1)
open(os.path.join(AQUI, 'index.html'), 'w', encoding='utf-8').write(pag)
resto = re.findall(r'/pages/[^"\'\s)]*', pag) + re.findall(r'/pages/[^"\'\s)]*', lic)
print('caminhos /pages/ que sobraram:', resto or 'nenhum')
