<div align="center">

<img src="assets/marca.svg" width="47" alt="">

# Biblioteca

*Há um livro fora de ordem. É o único em cores.*

[**Entrar na estante →**](https://ykauttiz.github.io/biblioteca/)

[![Uma capa de papel marfim entre lombadas cinza. Duas andorinhas vermelhas atravessam um fio.](docs/estante.webp)](https://ykauttiz.github.io/biblioteca/)

**VOLUME 01**　 /　 *Sobre o amor*　 /　 PRÉVIA

</div>

A estante começa com uma pergunta. Duas andorinhas atravessam a tela, um fio se curva entre elas e a pergunta reaparece nas mãos do leitor.

O primeiro livro de **Kauê Igor** ainda não tem título definitivo. Por enquanto, há seis páginas de teste para folhear. As lombadas cinza guardam lugar para as próximas obras do autor. A leitura é aberta, sem cadastro.

<div align="center">

<img src="docs/leitor.webp" width="75%" alt="O livro aberto na primeira dupla de páginas de teste"> <img src="docs/celular.webp" width="21.6%" alt="Vista da estante no celular">

[**Abrir a prévia**](https://ykauttiz.github.io/biblioteca/)　 ·　 [Ver a abertura em imagem](docs/abertura.webp)

</div>

## Dentro da estante

| Gesto | O que acontece |
| --- | --- |
| Toque na capa clara | O volume sai da estante e se abre. |
| Arraste a folha | A dobra acompanha o movimento. Também é possível tocar nas laterais ou usar ← e →. |
| Toque no marcador | O navegador guarda sua página para a próxima visita. Toque de novo para removê-la. |
| Ative o alto-falante | Ouça a retirada do livro, o papel, o marcador e a volta à madeira. |
| Escolha **Estante** ou pressione Esc | O livro volta ao lugar. |

<details>
<summary><strong>Oficina de encadernação · arte e movimento</strong></summary>

A abertura dura cinco segundos e pode ser pulada. O navegador desenha o fio em SVG, move as andorinhas e revela a estante sem carregar um vídeo. Quem prefere movimento reduzido entra direto na biblioteca.

- [Estante](shelf.js) — a textura da madeira e as dimensões das lombadas usam uma sequência determinística. Os exemplares cinza são decorativos e ficam fora da navegação por teclado.
- [Capa](style.css) — tipografia Cormorant Garamond, [andorinhas](assets/andorinha.svg) e [fio](assets/fio.svg) em traços vetoriais.
- [Leitor](app.js) — as viradas são sequenciais. Durante uma animação, os botões guardam somente a última intenção. Fechar o leitor cancela a fila.
- [Som](sound.js) — envelopes curtos, ruído filtrado e notas sintetizadas com Web Audio. O som vem desligado.
- [Teste](tests/reader.py) — abertura, navegação, marcador, arraste, comandos rápidos e reabertura.

</details>

<details>
<summary><strong>Executar e testar</strong></summary>

Rode na raiz do projeto e acesse [localhost:8000](http://localhost:8000).

```sh
python -m http.server 8000
```

Em outro terminal, execute o teste de navegador.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/reader.py
```

O teste simula 1280 × 800, 390 × 844, 320 × 568 e 844 × 390. A variável opcional `CHROMIUM` aceita o caminho para um executável instalado.

O GitHub Pages publica a raiz da branch `main`. O site funciona com arquivos estáticos locais. O marcador usa o armazenamento do próprio navegador e não sincroniza entre aparelhos.

</details>

<details>
<summary><strong>Colofão · créditos e licenças</strong></summary>

Autoria literária de Kauê Igor. A obra integral continua inédita. Os textos demonstrativos são exclusivos do protótipo do leitor.

- [StPageFlip 2.0.7](https://github.com/Nodlik/StPageFlip) · [licença MIT](assets/flip-LICENSE.txt)
- [Cormorant Garamond](assets/cormorant-garamond-LICENSE.txt) e [Manrope](assets/manrope-LICENSE.txt) · SIL Open Font License
- Referências de projeto · [Penguin Cover Design Award](https://www.penguin.co.uk/about/work-with-us/cover-design-award/what-the-judges-are-looking-for) · [Codrops](https://tympanus.net/codrops/2013/07/11/animated-books-with-css-3d-transforms/) · [web.dev](https://web.dev/articles/animations-and-performance/)

</details>

---

<div align="center"><i>O próximo volume ainda guarda o seu segredo.</i></div>
