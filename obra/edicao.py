"""Gera o leitor e a edição contínua a partir dos capítulos em UTF-8."""
from pathlib import Path
from html import escape
import json, re, math

root = Path(__file__).resolve().parents[1]
here = root / 'obra'
chapters = [p.read_text(encoding='utf-8').strip().split('\n\n') for p in sorted(here.glob('[0-9][0-9].txt'))]
title = 'O lado das setas'
author = 'Kauê Igor'
dedication = 'Para quem já ensaiou a conversa inteira e, na hora, pediu um copo d’água.'
notice = 'Romance de ficção inspirado em experiências e lembranças. Nomes, lugares, diálogos e acontecimentos foram recriados, combinados ou inventados. As passagens intituladas “Outra voz” são cenas imaginadas, não depoimentos nem registros dos pensamentos de pessoas reais.'
signature = '<span class="autograph">Kauê Igor</span>'
roman = 'I II III IV V VI VII VIII IX X XI XII XIII XIV'.split()
pages = []
sections = []
toc = []
def paragraph(p):
    body = escape(p)
    if p.startswith(('Outra voz —', 'Caio —')):
        body = '<strong>'+body+'</strong>'
    return '<p>'+body+'</p>'

def partition(paras):
    # Keep paragraphs whole. Minimize squared deviation from a full page,
    # avoiding a lone short line of dialogue at a turn.
    # Use complete spreads, so each chapter opens on a fresh pair of pages.
    costs = {(0,0): 0}
    parent = {}
    for end in range(1,len(paras)+1):
        total=0
        for i in range(end-1,-1,-1):
            total+=len(paras[i].split())
            if total>315 and i<end-1:
                break
            penalty = 2500 if paras[end-1].endswith((':',',')) else 0
            if paras[end-1].startswith(('Outra voz —', 'Caio —')):
                penalty += 15000
            for parity in (0,1):
                state = (end,1-parity)
                cost = costs.get((i,parity),math.inf) + (total-242)**2 + penalty
                if cost < costs.get(state,math.inf):
                    costs[state] = cost
                    parent[state] = (i,parity)
    groups=[]
    state=(len(paras),0)
    while state[0]:
        prev=parent[state]
        groups.append(paras[prev[0]:state[0]])
        state=prev
    return groups[::-1]

for number,(name,*paras) in enumerate(chapters,1):
    label=roman[number-1]+' · '+name
    toc.append([len(pages)+1,label])
    groups=partition(paras)
    sections.append(f'<section id="c{number}"><h2>{escape(label)}</h2>'+''.join(map(paragraph,paras))+'</section>')
    for j,group in enumerate(groups):
        heading = '<h2>'+escape(name)+'</h2>' if not j else ''
        end = signature if number==len(chapters) and j==len(groups)-1 else ''
        pages.append([label,heading+''.join(map(paragraph,group))+end])
if len(pages)%2:
    pages.append(['Colofão', '<h2>'+title+'</h2>'+paragraph(dedication)+paragraph(notice)+paragraph('Primeira edição digital · © Kauê Igor')])
data = dict(title=title,author=author,chapters=toc,pages=pages,dedication=dedication,notice=notice)
(root/'obra.js').write_text('const edition = '+json.dumps(data,ensure_ascii=False,indent=1)+';\n', encoding='utf-8')
links=''.join(f'<li><a href="#c{i}">{escape(name)}</a></li>' for i,(_,name) in enumerate(toc,1))
(root/'leitura.html').write_text(f'''<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} · {author}</title><meta name="theme-color" content="#0b1220"><link rel="icon" href="assets/marca.svg"><link rel="stylesheet" href="leitura.css?v=4"><link rel="stylesheet" href="leitura-design.css?v=2"><link rel="stylesheet" href="leitura-v2.css?v=4"><script defer src="storage.js?v=4"></script><script defer src="obra.js?v=final-2"></script><script defer src="leitura.js?v=18"></script>
<script defer src="offline.js?v=4"></script></head><body class="plain-reader"><main id="plain-reader">
<header class="reading-bar"><a href="index.html">← Estante</a><span class="reading-brand">{title}</span><div class="reading-tools"><a href="#sumario">Sumário</a><button type="button" id="reading-theme" aria-label="Alternar tema">Tema</button><button type="button" id="reading-smaller" aria-label="Diminuir texto">A−</button><button type="button" id="reading-larger" aria-label="Aumentar texto">A+</button></div><progress id="reading-progress" max="100" value="0" aria-label="Progresso de leitura"></progress></header>
<div class="front"><img width="300" height="460" src="obra/capa.jpg" alt="Duas figuras separadas por uma grande seta sobre fundo vermelho"><div><h1>{title}</h1>
<p>{author}</p><p><em>{dedication}</em></p>
<div class="reading-actions"><a class="primary" href="#c1">Começar a leitura →</a><a href="obra/o-lado-das-setas.epub" download>Baixar EPUB</a><button type="button" id="reading-resume" hidden>Continuar leitura</button></div></div></div>
<p class="note">{notice}</p>
<nav aria-label="Sumário" id="sumario"><h2>Sumário</h2><ol>{links}</ol></nav>
{''.join(sections)}{signature}
<footer class="reading-end"><span>Fim da edição</span><a href="#sumario">Voltar ao sumário</a><a href="index.html">Voltar à estante</a></footer></main></body></html>
''', encoding='utf-8')
print(len(pages),toc,sum(len(' '.join(c[1:]).split()) for c in chapters))

if __name__ == '__main__' and '--epub' in __import__('sys').argv:
    import subprocess
    book = f'<p><em>{dedication}</em></p><p>{notice}</p>'
    for n, (name,*paras) in enumerate(chapters):
        book+=f'<h1>{roman[n]} · {escape(name)}</h1>'+''.join(map(paragraph,paras))
    book+='<p><em>Kauê Igor</em></p>'
    subprocess.run(['pandoc','--from=html','-t','epub3','--toc','--toc-depth=1',
                    '--metadata','lang=pt-BR','--metadata','title='+title,
                    '--metadata','author='+author,'--metadata','toc-title=Sumário',
                    '--epub-cover-image='+str(here/'capa.jpg'),
                    '-o',str(here/'o-lado-das-setas.epub')],input=book,text=True,encoding='utf-8',check=True)
