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
(here/'obra.js').write_text('window.romanceEdition = '+json.dumps(data,ensure_ascii=False,indent=1)+';\n', encoding='utf-8')
links = []
for i, (start, name) in enumerate(toc, 1):
    end = toc[i][0] - 1 if i < len(toc) else len(pages)
    links.append(f'<li><a href="#c{i}">{escape(name)}<small class="folios">{start}–{end}</small></a></li>')
links = ''.join(links)
template=(root/'tools'/'modelo.html').read_text(encoding='utf-8')
(root/'leitura.html').write_text(template.format(id="setas",count=len(pages),counts=json.dumps([html.count("<p>") for _,html in pages]),title=title,author=author,base="",
    cover="obra/capa.jpg",alt="Duas figuras separadas por uma grande seta sobre fundo vermelho",
    epub="obra/o-lado-das-setas.epub",dedication=dedication,notice=notice,links=links,body="".join(sections)), encoding="utf-8")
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
