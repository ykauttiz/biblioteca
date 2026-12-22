# Edição final — revisão de ritmo e emoção

A revisão comprime cenas com a mesma função, reduz explicações retrospectivas e preserva os objetos recorrentes (mapa, bilhetes, pulseira, estrelas, assento, som do pão). Mantém o protagonista falível, a autonomia das personagens e a perda sem reconciliação. O capítulo final não oferece uma cura instantânea: a história amorosa acabou; a saudade permanece. Os fatos privados são ficcionalizados, sem publicar nomes de terceiros, transcrições ou identificadores.

| Capítulo | Antes (incl. título) | Depois (incl. título) |
|---|---:|---:|
| I | 4486 | 3413 |
| II | 4622 | 3187 |
| III | 4206 | 2792 |
| IV | 5302 | 3817 |
| V | 4866 | 3461 |
| VI | 4863 | 3539 |
| VII | 7160 | 4027 |

Total: 24202 palavras por espaços, sem títulos; 100 páginas. 28 intervenções de condensação ou reescrita de cenas. Assinatura no final dos três formatos. Integridade da partição e CRC do EPUB de origem conferidos. A revisão foi guiada por princípios de subtexto, função de cena e concisão do desfecho, com referências a Cambridge University Press (Burton e Poster, Beginnings and endings; tension and pace, 2022) e George Saunders (What writers really do when they write, 2017).

Aberturas de capítulos e ganchos foram preservados; a prioridade deixou de ser contagem de páginas. Uma nota literária não pode garantir a reação de leitores reais.

## Limites
A edição usa relatos e trechos recuperáveis, não a totalidade das conversas e mídias. O leitor foi corrigido no mesmo conjunto de alterações.


## Leitor
- Capas rígidas passam por transição de opacidade de spreads inteiros em vez de dobra/rotação de folhas; contracapa centralizada, com medidas e tipografia relativas à capa.
- Fechamento cancela animação, quadro, gesto e fila sem redesenhar; limpeza única e síncrona no botão e no Escape, inclusive com reabertura rápida. Removida a animação de pouso concorrente da estante.
- Paginação variável nos testes; novos casos de regressão de capa, contracapa, fechamento durante abertura e virada, reabertura, fechamento nativo e movimento reduzido.
- Marcadores usam uma nova chave porque o conteúdo mudou de posição; a fita antiga não é reaproveitada numa página incorreta. Preferências de leitura permanecem.
- Cache versionado de JS, CSS e texto. A capa original e o EPUB foram preservados quanto à identidade visual.
- Teste de navegador criado, mas execução depende de acesso ao ambiente do projeto. Não confundir teste escrito com teste executado.

## Verificação realizada após a gravação
- 752 parágrafos correspondem, um a um, nos sete capítulos em TXT, leitor, HTML contínuo e EPUB.
- 24.202 palavras, 100 páginas, sumário, assinatura única e fim conferidos.
- CRC de 15 entradas do EPUB e identidade binária da capa conferidos.
- Sintaxe JavaScript válida; 11 verificações de lógica executadas em ambiente simulado usando as funções reais do app.js: cancelamento de animação, gesto e fila, restauração da estante, limpeza idempotente, evento atrasado e transição sem rotação da capa.
- A execução visual no Chromium ainda não foi confirmada. O teste tests/cover_regression.py foi incluído para quatro tamanhos e dois modos de movimento.
