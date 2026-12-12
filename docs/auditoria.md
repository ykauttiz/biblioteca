# Auditoria de estabilidade do leitor

A revisão preservou o acervo, a dobra livre e as preferências. Ela investigou a versão publicada, sem adicionar conteúdo da obra definitiva.

| Cenário | Proteção |
| --- | --- |
| JavaScript desativado ou arquivo principal ausente | Link para a prévia em HTML puro, inclusive com movimento reduzido. |
| Mudança de altura, orientação, troca de aba ou perda de foco durante arraste | Cancela o arraste transitório, libera a captura e restaura a folha estável. |
| Movimento reduzido é ativado no meio de uma animação | O leitor descarta a transição pendente e monta a folha estável. |
| Primeira visita, áudio bloqueado ou aba em segundo plano | Ativação optativa; uma retomada antiga não passa por cima de uma escolha mais recente de silenciar. |
| Pular abertura com teclado | O foco vai para o volume, em vez de sumir junto com a abertura. |
| Modo foco | Controles ficam discretos, mas ainda legíveis. |

### Por que as correções foram feitas

- [Pointer Events — especificação W3C](https://www.w3.org/TR/pointerevents3/) e [touch-action — documentação MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action): captura, cancelamento e coexistência com rolagem do navegador.
- [WCAG 2.2: movimentos de arraste](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements) e [refluxo](https://www.w3.org/WAI/WCAG22/Understanding/reflow): toque e botões continuam disponíveis; a auditoria inclui 320 px e letras maiores.
- [W3C WAI: padrão de diálogo modal](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/): abertura, Esc e retorno de foco.
- [Política de autoplay do Chromium](https://developer.chrome.com/blog/autoplay) e [Page Visibility API](https://developer.mozilla.org/en-US/docs/Web/API/Document/visibilitychange_event): áudio inicia após escolha e é interrompido em segundo plano.
- [Movimento reduzido — documentação MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/prefers-reduced-motion): respeitar a configuração do sistema também após a página aberta.

Os testes automatizados encontram regressões nos casos cobertos, mas não são certificação WCAG nem substituem validação em aparelhos físicos e com tecnologias assistivas.
