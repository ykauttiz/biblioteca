# Revisão das decisões

- Manter leitor físico e conteúdo: regressões anteriores cobertas por testes; não reescrever sem necessidade.
- CSS editorial separado: manter, mas retirar regras duplicadas e mover estilos da leitura contínua para livro.css.
- Metadados da obra: derivar da edição em vez de números fixos.
- Iluminação: limitar leitura de geometria a um quadro e respeitar movimento reduzido.
- Fontes locais: manter preload e remover declaração duplicada.
- Testes: verificar metadados e incluir alterações de assets no gatilho de PR.
- Publicação: GitHub Pages ainda publica independentemente dos testes; migrar para deploy condicionado exige verificar configuração do repositório. Não afirmar que existe essa proteção.
- Pendências: auditoria visual, Lighthouse, axe e aparelhos físicos; não há medições comprovadas.
