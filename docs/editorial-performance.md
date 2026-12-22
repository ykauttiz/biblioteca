# Refinamento editorial e desempenho

Paleta de nogueira escura, marfim e latão; hierarquia editorial, controles discretos, acabamento de estante e caderno. Mantida a geometria do leitor e a capa.

Otimizações: textura procedural adiada e reduzida de 226.500 para 58.240 segmentos aproximados; animações ambientais finitas; fonte principal pré-carregada; font-display swap; blur de backdrop desativado em telas pequenas; renderização sob demanda de seções da leitura contínua; reutilização de DOMParser e restauração direta de páginas da mesma edição.

Referências: https://web.dev/articles/animations-guide e https://web.dev/articles/optimize-cls/ e https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Performance/CSS . Não foram medidos ganhos de Lighthouse ou Core Web Vitals. A revisão não substitui inspeção visual em dispositivos físicos.
