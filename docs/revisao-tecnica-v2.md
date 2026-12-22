# Revisão técnica do leitor

Base 0c57cc3. A primeira suíte ampliada falhou por esperar sete capítulos em vez de consultar a edição. Corrigidas as verificações fixas do sumário e da leitura contínua. Todos os testes agora são executados mesmo quando um falha, mantendo a falha global visível.

## Novidades
- Caderno local, pesquisa sem acentos, abertura de página, cópia de trechos, anotações com edição e exclusão, backup JSON e restauração validada, estimativa de tempo e retomada por página e fração de rolagem.
- Progresso separado do marcador manual. Âncora textual permite recuperação quando o texto permanece em edição futura; não há promessa de migração de trechos reescritos.
- Novo módulo JS/CSS isolado, diálogo nativo, estados de foco e feedback acessível. Texto do usuário inserido por textContent; importação limitada a 2 MB e 500 notas.
- Mantidas a obra, as 108 páginas, a capa, os efeitos e a abertura da edição ampliada.

## Limites
Dados locais não sincronizam dispositivos. A estimativa de leitura é aproximada. Exportação não inclui preferências globais nem fita manual. Testes de navegador, em especial os novos cenários, devem ser verificados no GitHub Actions. Não se afirma compatibilidade completa com leitores de tela ou aparelhos físicos.

## Segunda passagem
- Caderno disponível no rodapé também em celulares; resultados destacam a palavra localizada, permitem salvar o trecho e copiar links por página com identificador de edição. Estatística de páginas abertas, distinta de páginas efetivamente lidas; exportação TXT adicional.
- A rolagem atualiza a memória imediatamente e grava com debounce; fechamento e pagehide preservam o estado. Links de uma edição incompatível não abrem uma página aleatória.
- Validação numérica de preferências, fallback de textura sem Canvas e limite de três segundos para a sincronização HTTP do relógio.
