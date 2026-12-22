# Revisão editorial — edição expandida

O lado das setas · Kauê Igor

Revisão integral dos sete capítulos na perspectiva de continuidade, com reescrita da abertura, inserção de cenas originais, revisão do rompimento final e novo desfecho. A estrutura e as passagens literariamente fortes foram preservadas. A ampliação não é uma substituição de cada frase.

| Capítulo | Palavras antes (aprox.) | Palavras depois (aprox.) |
|---|---:|---:|
| I | 2471 | 3542 |
| II | 2788 | 3782 |
| III | 2455 | 3361 |
| IV | 2859 | 3668 |
| V | 3087 | 3989 |
| VI | 2853 | 3995 |
| VII | 3778 | 5341 |

Contagem por espaços, incluindo títulos dos capítulos. 114 páginas interativas. Sumário e parágrafos gerados da mesma fonte.

## Decisões

- A tecla ganha uma busca concreta e prazo; o mapa se torna o primeiro mistério.
- A infância ganha humor, iniciativa comercial e um pequeno conflito de autoria.
- A garota da sala da lua ganha um filme, um interesse próprio e um resultado independente do romance.
- A menina do banco verde ganha um trabalho de ciência e uma exposição; a relação se desenvolve também fora do conflito.
- A leitora da torre ganha uma relação independente com a biblioteca, além de seus próprios planos e escolhas.
- O trabalho e a ambição do narrador têm cenas concretas, não apenas declarações.
- O rompimento tem diálogo direto, em vez de apenas resumo retrospectivo.
- O último capítulo desenvolve a experiência coletiva e a escolha de não fazer da criação um pretexto para pressionar alguém. O fechamento permanece aberto.
- A obra é ficção. Nenhum registro privado, identificação de terceiros ou transcrição de conversas pessoais foi publicado.

## Verificação

A geração nesta revisão confere, em memória, que as páginas reconstituem todos os parágrafos e que cada capítulo inicia em página ímpar. A execução dos testes de navegador e do teste Python completo não foi realizada neste ambiente remoto. Antes de integrar, executar `python obra/edicao.py --epub` e `python tests/book.py`, além dos testes de interface descritos no README.

EPUB: gerado (777256 bytes).

Segunda conferência: fotografia do ônibus e exposição em sequência cronológica; localização do computador esclarecida; desfecho sem repetição de movimento. Todos os 15 CRCs do EPUB anterior verificados e EPUB reempacotado a partir dos mesmos parágrafos.

Ajustes técnicos: os quatro testes com contador fixo agora calculam o total a partir de obra.js; o gerador explicita UTF-8 também no Windows. A mudança foi preparada para revisão, sem alterar a branch main. Os testes de navegador ainda precisam ser executados.
