"""Gera leitura HTML e EPUB a partir das páginas editoriais."""
from html import escape as esc
from pathlib import Path
from urllib.parse import urlsplit, urldefrag
import json
import subprocess
import sys

folder = Path(__file__).resolve().parent
pages = json.loads((folder/'paginas.json').read_text(encoding='utf-8'))
# O número de página é um endereço permanente nos três leitores.
assert len(pages) >= 1000 and len(pages) % 10 == 0
for i, page in enumerate(pages):
    assert bool(page.get('section')) == (i % 10 == 0), f'Seção inválida na página {i+1}'
    assert page['text'].strip() and page['title'].strip()
for key in ['text', 'title']:
    assert len({p[key].casefold().strip() for p in pages}) == len(pages), f'Repetição em {key}'

drawings = {
    15: ("maos", "Das dez pessoas que sabem o truque, nove levantam a mão. Das outras noventa, nove também levantam. Nove acertos em dezoito respostas."),
    17: ("relato", "O toque do telefone é observável. A ligação ser uma resposta à oração é uma interpretação."),
    151: ("luz", "O sinal luminoso de uma estrela a cinquenta anos-luz leva cinquenta anos para chegar ao observador."),
    252: ("memoria", "De uma mesma pessoa, duas cópias herdam as mesmas lembranças. A memória sozinha permite distingui-las?"),
    562: ("sabado", "Se os dois vão ao jogo, cada um ganha quatro pontos. Quem dorme ganha dois. Quem chega sozinho à quadra fica com zero. Quando as decisões coincidem, ninguém ganha mudando sozinho."),
    679: ("canecas", "Dois amigos gostam só de café, um só de chá e dois de ambos. Ao somar quatro e três, contei duas pessoas duas vezes."),
    722: ("hotel", "O hóspede do quarto 1 vai para o 2, o do 2 para o 3 e assim por diante. Sem um último quarto, ninguém perde a vaga.")
}
title = 'E se couber mais?'
author = 'Kauê Igor'
opening = 'Um ensaio sobre Deus, o universo e o direito de ter dúvidas'
note = ('Chamo minha maneira de duvidar de Abertismo de bolso. É uma expressão pessoal. '
        'Os exemplos, inclusive os escritos em primeira pessoa, podem ser hipotéticos. Há diagramas nas páginas 15, 17, 151, 252, 562, 679 e 722. As leituras indicadas em cada página '
        'permitem conferir conceitos e conhecer outras posições. Minhas conclusões são minhas. '
        'A primeira parte termina na página 300. A conversa volta no último caderno. A partir da 301 você pode abrir os cadernos de investigação em qualquer ordem. '
        f'As {len(pages)} páginas numeradas são unidades desta edição digital. No EPUB o texto se adapta à tela.')
def citation(parsed):
    host = parsed.hostname.removeprefix('www.')
    slug = parsed.path.strip('/').split('/')[-1]
    if host == 'plato.stanford.edu':
        return 'Stanford Encyclopedia of Philosophy · ' + slug.replace('-', ' ')
    if host in {'pubmed.ncbi.nlm.nih.gov', 'pmc.ncbi.nlm.nih.gov'}:
        return ('PubMed · PMID ' if host.startswith('pubmed.') else 'PubMed Central · ') + slug
    publishers = {
        'pluralism.org': 'The Pluralism Project · Harvard',
        'science.nasa.gov': 'NASA Science', 'astrobiology.nasa.gov': 'NASA Astrobiology',
        'home.cern': 'CERN', 'rpl.hds.harvard.edu': 'Religion and Public Life · Harvard',
        'openstax.org': 'OpenStax', 'humanorigins.si.edu': 'Smithsonian · Human Origins',
        'bible.usccb.org': 'Bíblia · USCCB', 'quran.com': 'Alcorão · Quran.com',
        'heritage.iitk.ac.in': 'Bhagavad Gita · IIT Kanpur',
        'suttacentral.net': 'SuttaCentral', 'einstein-online.info': 'Einstein Online',
        'nature.com': 'Nature', 'scielo.br': 'SciELO',
    }
    return 'Leitura · ' + publishers.get(host, host)


# Títulos bibliográficos conferidos, sem dependência de rede na geração.
articles = json.loads((folder/'artigos.json').read_text(encoding='utf-8'))
assert set(articles) <= {p['source'] for p in pages}
references = []
topic = ''
body, epub, contents, chapters, leaves = [], [], [], [], []
topics = [[n,p['topic']] for n,p in enumerate(pages,1) if p.get('topic')]
assert topics[0][0] == 1 and all(start%10 == 1 for start,_ in topics)
for n, page in enumerate(pages,1):
    if (n-1) % 10 == 0:
        if page.get('topic'):
            if contents:
                contents.append('</ol></details></li>')
            end = next((start-1 for start,_ in topics if start>n),len(pages))
            contents.append(f'<li class="subject"><details><summary>{esc(page["topic"])} <small>{n}–{end}</small></summary><ol>')
        group = page['section']
        if n > 300:
            group = f'Caderno {(n-301)//10+1} · {group}'
        if n > 1:
            references.append('</ol></section>')
        topic = page.get('topic', topic)
        references.append(f'<section><h2><small>{esc(topic)}</small>{esc(group)}</h2><ol>')
        chapters.append([n,group])
        contents.append(f'<li><a href="#c{len(chapters)}">{esc(group)}<small class="folios">{n}–{min(n+9,len(pages))}</small></a></li>')
        body.append(f'<section id="c{len(chapters)}"><h2>{esc(group)}</h2>')
        epub.append(f'<h1>{esc(group)}</h1>')
    heading = esc(page['title'])
    source = page['source'].strip()
    parsed = urlsplit(source)
    assert parsed.scheme == 'https' and parsed.hostname
    label = citation(parsed)
    link = f'<a href="{esc(source)}" target="_blank" rel="noopener noreferrer">{esc(label)} ↗</a>'
    details = link
    if source in articles:
        details = (f'<a href="{esc(source)}" target="_blank" rel="noopener noreferrer">'
                   f'<cite lang="en">{esc(articles[source])}</cite> {esc(label)} ↗</a>')
    references.append(
        f'<li data-page="{n}" data-domain="{esc(parsed.hostname)}">'
        f'<a href="index.html#p{n}"><span>Pág. {n}</span> {heading}</a>{details}</li>')
    picture = ''
    if n in drawings:
        index,alt = drawings[n]
        picture = f'<figure><img tabindex="0" role="button" title="Ampliar diagrama" width="447" height="447" src="{index}.png" alt="{alt}"><figcaption>{alt}</figcaption></figure>'
    text = ''.join('<p>'+esc(para.strip())+'</p>' for para in page['text'].split('\n\n') if para.strip())

    body.append(f'<div id="p{n}" class="passage"><h3>{n} · {heading}</h3>{text}{picture}<div class="source">{link}</div></div>')
    if n % 10 == 0:
        body.append('</section>')
    figure = picture.replace('src="', 'src="ensaio/')
    signature = '<span class="autograph">Kauê Igor</span>' if n == len(pages) else ''
    leaves.append([group,f'<h2>{heading}</h2>{text}{figure}<div class="source">{link}</div>{signature}'])
    printpic = picture.replace('tabindex="0" role="button" title="Ampliar diagrama" ', "")
    epub.append(f'<h2>{n} · {heading}</h2>{text}{printpic}<p>{link}</p>')
contents.append('</ol></details></li>')
epub.append('<p><em>Kauê Igor</em></p>')
front = f'<p><em>{opening}</em></p><p>Para quem ainda está digitando.</p><p>{note}</p><p>© 2026 Kauê Igor · Edição revista</p><img class="seal" width="96" src="../assets/selo.png" alt="Biblioteca de Kauê Igor">'
dedication = "Para quem ainda está digitando."
data=dict(title=title,author=author,chapters=chapters,topics=topics,pages=leaves,dedication=dedication,notice=note)
(folder/'obra.js').write_text('window.essayEdition = '+json.dumps(data,ensure_ascii=False,indent=1)+';\n',encoding="utf-8")
template=(folder.parent/'tools'/'modelo.html').read_text(encoding="utf-8")
html=template.format(id="ensaio",count=len(pages),counts=json.dumps([fragment.count("<p>") for _,fragment in leaves]),title=title,author=author,base="../",
    cover="capa.jpg",alt="Uma galáxia sai de um bolso sobre fundo azul.",epub="e-se-couber-mais.epub?v=rev2",
    dedication=dedication,notice=note,links="".join(contents),body="".join(body))
html = html.replace('Baixar EPUB</a>', 'Baixar EPUB</a><a href="fontes.html">Consultar fontes</a>')
references.append('</ol></section>')
addresses = {urldefrag(p['source']).url for p in pages}
guide = (folder/'modelo-fontes.html').read_text(encoding='utf-8').format(
    items='\n'.join(references), total=len(pages), distinct=len(addresses))
(folder/'fontes.html').write_text(guide, encoding='utf-8')
(folder/'index.html').write_text(html,encoding="utf-8")
if '--web-only' not in sys.argv:
    subprocess.run(['pandoc','-f','html','-t','epub3','--toc','--toc-depth=1','--metadata','lang=pt-BR',
                    '--metadata','title='+title,'--metadata','author='+author,'--metadata','toc-title=Sumário',
                    '--epub-cover-image=capa.jpg','-o','e-se-couber-mais.epub'],cwd=folder,
                   input=front+''.join(epub),text=True,check=True)
print(len(pages),'páginas,',sum(len(p['text'].split()) for p in pages),'palavras,',len(addresses),'endereços distintos sem fragmentos')
