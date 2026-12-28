# Como manter a Biblioteca

[Acervo](../README.md) · [Guia de leitura](leitura.md) · [Testes no GitHub](../.github/workflows/book-reader.yml)

## Onde editar

| Área | Origem | Saída |
| --- | --- | --- |
| Estante | [Página inicial](../index.html), [scripts](../src/js/), [estilos](../src/css/) | Site estático |
| Romance | [Capítulos numerados](../obra/), [editor](../obra/edicao.py) | obra/obra.js, leitura.html e EPUB |
| Ensaio | [Páginas](../ensaio/paginas.json), [referências](../ensaio/artigos.json), [editor](../ensaio/editar.py) | ensaio/obra.js, index.html e fontes.html dentro de ensaio/ e EPUB |
| Leitura contínua | [Modelo das duas obras](../tools/modelo.html) e [modelo da bibliografia](../ensaio/modelo-fontes.html) | HTML publicado pelos editores |
| Offline | [Gerador do manifesto](../tools/manifest.py) e [service worker](../sw.js) | Lista de recursos e versão do cache |

Edite as origens. Alterações manuais nos arquivos gerados se perdem na próxima compilação. Mantenha o service worker na raiz para alcançar também as páginas do ensaio.

O [catálogo](../src/js/catalogo.js) associa cada capa à edição, à leitura contínua e ao EPUB. Preserve os identificadores das edições para manter os links compartilhados. O [índice](../src/js/indice.js) alimenta a busca, o caderno e o mapa. A [persistência](../src/js/storage.js) é compartilhada pelos leitores.

## Gerar e conferir

Use Python 3.12 e Node.js 22. Execute os comandos na raiz. Para alterar apenas a interface, basta atualizar o manifesto e conferir o resultado.

```sh
python tools/manifest.py
python tools/check.py
```

Para alterar os modelos, use `python tools/build.py`. Se o texto ou as ilustrações mudarem, instale o Pandoc e recrie também os EPUBs.

```sh
python tools/build.py --epub
python tools/check.py
git diff --check
```

O verificador confere sintaxe, edições, caminhos locais, âncoras, dependências, cache e armazenamento. Ele não consulta os sites externos da bibliografia. Revise os arquivos gerados no diff antes de publicar.

## Testes de navegador

```sh
python -m pip install playwright==1.62.0
python -m playwright install chromium
python tests/reader.py
python tests/acervo.py
python tests/offline.py
python tests/privacy.py
```

Os testes iniciam seus próprios servidores ou abrem arquivos locais. A [matriz completa](../.github/workflows/book-reader.yml) inclui compatibilidade com Chromium, Firefox e WebKit. Para reproduzir manualmente, execute `python -m http.server 8000 --bind 127.0.0.1` e abra [a estante](http://127.0.0.1:8000/).

## Arquivo editorial e técnico

Os registros abaixo documentam etapas anteriores. Nomes de arquivos e contagens refletem a data de cada revisão.

- **Romance** · [Edição ampliada](edicao-ampliada.md) · [Revisão literária](revisao-literaria.md) · [Voz autoral](revisao-autoral.md) · [Edição final](edicao-final.md)
- **Ensaio** · [Fontes, critérios e limites](revisao-ensaio.md)
- **Experiência** · [Ideias](ideias.md) · [Movimento](motion-review.md) · [Acabamento](revisao-de-acabamento.md) · [Decisões](revisao-decisoes.md)
- **Engenharia** · [Auditoria](auditoria.md) · [Desempenho](editorial-performance.md) · [Revisão técnica](revisao-tecnica-v2.md)

## Segurança e dados de leitura

As quatro páginas públicas restringem scripts, conexões e workers à mesma origem. Estilos embutidos permitem os ajustes de leitura e as transformações das folhas. A política de referência evita enviar o endereço da leitura aos sites da bibliografia.

O armazenamento do navegador é compartilhado por origem. Projetos no mesmo domínio do GitHub Pages não ficam isolados por pasta. Para separar a Biblioteca de outros aplicativos do autor, publique-a em uma origem exclusiva. Não coloque segredos em arquivos do site, no cache offline ou no armazenamento do leitor.

O teste de privacidade usa o caminho `/biblioteca/`. O teste do caderno simula indisponibilidade de espaço. A recuperação de gravações parciais é uma tentativa de desfazer alterações. O navegador não oferece transações entre várias chaves de localStorage.

Ao atualizar uma ação do GitHub, confira a origem e fixe o SHA completo. Mantenha as permissões de leitura e a opção `persist-credentials: false`.
