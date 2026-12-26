"""Gera leitura HTML e EPUB a partir das páginas editoriais."""
from html import escape as esc
from pathlib import Path
from urllib.parse import urlsplit
import json
import subprocess

folder = Path(__file__).resolve().parent
pages = json.loads((folder/'paginas.json').read_text(encoding='utf-8'))
assert len(pages) == 300
drawings = {
    1: (0, 'Uma galáxia numa xícara e uma cadeira vazia.'),
    10: (1, 'Uma bússola diante de caminhos que se separam.'),
    51: (2, 'Livro aberto junto a uma janela sobre a vila.'),
    61: (3, 'Vela ao lado de uma tigela de água.'),
    151: (5, 'Uma pessoa observa o céu com um telescópio.'),
    161: (4, 'Uma formiga percorre uma folha dobrada.'),
    211: (6, 'Uma silhueta feita de galhos e raízes.'),
    300: (7, 'Mochila ao lado da porta aberta ao amanhecer.'),
}
title = 'E se couber mais?'
author = 'Kauê Igor'
opening = 'Um ensaio sobre Deus, o universo e o direito de ter dúvidas'
note = ('Chamo minha maneira de duvidar de Abertismo de bolso. É uma expressão pessoal. '
        'Os exemplos, inclusive os escritos em primeira pessoa, podem ser hipotéticos. Os desenhos ajudam a pensar. As leituras indicadas em cada página '
        'permitem conferir conceitos e conhecer outras posições. Minhas conclusões são minhas. '
        'As 300 páginas numeradas são unidades desta edição digital. No EPUB o texto se adapta à tela.')
body, epub, contents = [], [], []
for n, page in enumerate(pages,1):
    if (n-1) % 10 == 0:
        group = esc(page['section'])
        contents.append(f'<a href="#p{n}"><b>{n:03}</b> {group}</a>')
        epub.append(f'<h1>{group}</h1>')
    heading = esc(page['title'])
    source = page['source'].strip()
    parsed = urlsplit(source)
    assert parsed.scheme == 'https' and parsed.hostname
    link = f'<a href="{esc(source)}" target="_blank" rel="noopener noreferrer">Para ler mais · {esc(parsed.hostname.removeprefix("www."))} ↗</a>'
    picture = ''
    if n in drawings:
        index,alt = drawings[n]
        picture = f'<img src="fig{index}.jpg" alt="{alt}">'
    text = ''.join('<p>'+esc(para.strip())+'</p>' for para in page['text'].split('\n\n') if para.strip())
    if n == len(pages):
        text += '<p class="signature">Kauê Igor</p>'
    if parsed.hostname == "plato.stanford.edu":
        link = link.replace("Para ler mais · plato.stanford.edu", "Stanford Encyclopedia of Philosophy · " + parsed.path.strip("/").split("/")[-1].replace("-", " ").capitalize())
    elif parsed.hostname in {"pubmed.ncbi.nlm.nih.gov","pmc.ncbi.nlm.nih.gov"}:
        link = link.replace("Para ler mais · "+parsed.hostname,"Artigo · "+parsed.hostname.split(".")[0].upper()+" "+parsed.path.strip("/").split("/")[-1])
    body.append(f'<article id="p{n}" tabindex="-1"><small>{n:03} · {group}</small><h2>{heading}</h2>{picture}{text}<footer>{link}</footer></article>')
    epub.append(f'<h2>{n} · {heading}</h2>{picture}{text}<p>{link}</p>')
front = f'<p><em>{opening}</em></p><p>Para quem ainda está digitando.</p><p>{note}</p><p>© 2026 Kauê Igor · Primeira edição digital</p><img class="seal" width="96" src="../assets/selo.png" alt="Biblioteca de Kauê Igor">'
html = f'''<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<title>{title} · {author}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="{opening}">
<meta name="theme-color" content="#101934">
<link rel="icon" href="../assets/marca.svg">
<link rel="stylesheet" href="livro.css?v=1">
<script src="livro.js?v=1" defer></script>
<script src="../offline.js?v=4" defer></script></head>
<body><header><a href="../index.html">← Estante</a><span>{title}</span>
<nav aria-label="Leitura"><a href="#indice" id="toc">Índice</a><button id="pin" aria-pressed="false">Marcar</button><button id="settings" aria-label="Opções de leitura">Aa</button></nav></header>
<main>
<section id="intro"><img id="art" src="capa.jpg" alt="Uma galáxia sai de um bolso azul."><div><small>KAUÊ IGOR · ENSAIO ILUSTRADO</small>
<h1>{title}</h1><p>{opening}</p><a class="primary" id="start" href="#p1">Começar a ler →</a><a id="saved" hidden></a><a href="e-se-couber-mais.epub" download>Baixar EPUB</a>
<details><summary>Sobre esta edição</summary>{front}</details></div></section>
<section id="indice"><a id="back-home" href="#intro">← Voltar ao livro</a><h2>Por onde começar?</h2>
<label>Pesquisar nas 300 páginas<input type="search" placeholder="Ex. consciência" id="query" maxlength="90"></label>
<div id="matches" aria-live="polite"></div><div id="sections">{''.join(contents)}</div></section>
{''.join(body)}
</main>
<dialog id="options" aria-label="Opções de leitura"><form method="dialog"><button aria-label="Fechar">×</button></form>
<h2>Sua leitura</h2><label>Tamanho da letra <input type="range" id="size" min="16" max="30" value="20"></label>
<label><input type="checkbox" id="night"> Papel escuro</label><label><input type="checkbox" id="flow"> Leitura contínua</label>
<a href="#p1" id="reset">Voltar ao início</a></dialog>
<nav id="bar" aria-label="Paginação"><button id="prev" aria-label="Página anterior">←</button><label><input type="number" id="num" aria-label="Ir para página" min="1" max="300"> / 300</label><button id="next" aria-label="Próxima página">→</button></nav>
<div id="alert" role="status"></div></body></html>'''
(folder/'index.html').write_text(html,encoding="utf-8")
subprocess.run(['pandoc','-f','html','-t','epub3','--toc','--toc-depth=1','--metadata','lang=pt-BR',
                '--metadata','title='+title,'--metadata','author='+author,'--metadata','toc-title=Sumário',
                '--epub-cover-image=capa.jpg','-o','e-se-couber-mais.epub'],cwd=folder,
               input=front+''.join(epub),text=True,check=True)
print(len(pages),'páginas,',sum(len(p['text'].split()) for p in pages),'palavras,',len({p['source'] for p in pages}),'referências distintas')
