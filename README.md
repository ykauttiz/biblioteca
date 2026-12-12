<div align="center">

<img width="56" src="assets/marca.svg" alt="">

# Biblioteca

**K A U Ê　 I G O R**

Uma estante para os livros que escrevo. Leitura aberta a todos.

[**Entrar na biblioteca ↗**](https://ykauttiz.github.io/biblioteca/)　 · 　[O primeiro volume](#primeiro-volume)　 · 　[Nos bastidores](#nos-bastidores)

[![Uma lanterna ilumina a estante de madeira diante de um lago sob a lua crescente](docs/estante.webp)](https://ykauttiz.github.io/biblioteca/)

✦

</div>

## Primeiro volume

**Sobre o amor**　·　Título provisório　·　Em breve

Esta primeira edição da estante permite testar o gesto de abrir um livro, dobrar a ponta da folha e marcar uma página para depois. As seis páginas de demonstração são independentes do manuscrito. A obra completa continua inédita.

<div align="center">
<img src="docs/leitor.webp" width="74%" alt="Leitor de duas páginas no computador">
<img src="docs/celular.webp" width="21%" alt="Leitor de uma página no celular">
</div>

## Como ler

| Quero | Como fazer |
| --- | --- |
| Entrar direto | Selecione **Pular abertura** durante a vinheta. |
| Tirar o livro da estante | Toque na capa ou escolha **Abrir prévia**. |
| Folhear | Arraste o canto da folha, use os botões ou as teclas ← e →. |
| Retomar uma página | Toque no marcador. A posição fica salva neste navegador. Toque de novo para remover. |
| Ouvir as folhas | Ative o alto-falante na estante. O som começa desligado. |
| Fechar o livro | Escolha **Estante** ou pressione Esc. |

## Nos bastidores

A cena usa HTML, CSS e JavaScript. A vinheta de cinco segundos foi criada no Canva. A capa em SVG, os reflexos, as partículas e o movimento do volume respondem ao navegador. A preferência de movimento reduzido pula a introdução e simplifica as transições.

Os recursos ficam em `assets/`. A estante funciona sem contas, serviços de análise ou fontes externas. O único dado salvo pela aplicação é o marcador local.

### Executar

Na raiz do repositório, execute `python -m http.server 8000` e abra [localhost:8000](http://localhost:8000). O GitHub Pages publica a raiz de `main`.

### Verificar o leitor

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/reader.py
```

O teste cobre 1280 × 800, 390 × 844, 320 × 568 e 844 × 390. Para usar um Chromium já instalado, defina a variável de ambiente `CHROMIUM` com o caminho do executável.

### Créditos

- Virada de páginas com [StPageFlip 2.0.7](https://github.com/Nodlik/StPageFlip) · [MIT](assets/flip-LICENSE.txt)
- Tipografia [Cormorant Garamond](assets/cormorant-garamond-LICENSE.txt) e [Manrope](assets/manrope-LICENSE.txt) · SIL Open Font License
- Referência de movimento para a capa · [Animated Books with CSS 3D Transforms](https://tympanus.net/codrops/2013/07/11/animated-books-with-css-3d-transforms/)
- Cenário e vinheta produzidos com auxílio de IA. Os textos de teste servem apenas para demonstrar a interface.

---

<div align="center">Kauê Igor　·　Obras autorais para leitura pública</div>
