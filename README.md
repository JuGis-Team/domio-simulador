# Simulador do Dômio (P04)

Protótipo de alta fidelidade, guiado por etapas: uma solicitação (vazamento na garagem) do começo ao fim, no WhatsApp da moradora, no WhatsApp do zelador e no painel do síndico.
Decisões de referência: D-031 a D-039. A especificação original não faz parte deste repositório.

## Abrir

Dois cliques em `index.html` (Chrome ou Safari). Não precisa instalar nada nem de internet.

## Desenvolvimento com Live Server

1. Abra a pasta deste repositório no VS Code.
2. Com a extensão **Live Server** (`ritwickdey.LiveServer`) instalada, clique com o botão direito em `index.html` e escolha **Open with Live Server**.
3. O simulador será aberto em `http://127.0.0.1:3000/index.html`. Ao salvar HTML ou JavaScript, a página será recarregada; alterações de CSS são aplicadas sem recarregar a página inteira.

O Prettier formata os arquivos compatíveis ao salvar, com três espaços por nível de indentação. Para encerrar o servidor, clique em **Port: 3000** na barra inferior do VS Code.

## Como funciona

- 6 etapas no topo. A tela de quem age abre sozinha, com um aviso ("agora é com o zelador").
- Antes de trocar automaticamente de persona, a confirmação permanece na tela por 4 segundos. O painel lateral mostra a próxima persona, o contador regressivo e os controles de leitura. Em telas pequenas, essas informações aparecem em uma faixa compacta, sem sobrepor a conversa. "Ir agora" adianta a troca; "Ler com calma" mantém a tela até você continuar. Navegar pelas abas ou etapas, recomeçar ou executar outra ação cancela a troca pendente. A contagem fica suspensa quando a página está em segundo plano.
- Abas para ver o que cada pessoa vê na mesma etapa. A explicação ao lado diz o que fazer e o que cada um vê.
- Após o prazo da tarefa do roteiro, os atalhos de conclusão e dúvida aguardam o avanço de dia. Para concluir no mesmo dia, o executor informa explicitamente por texto ou áudio e confirma a conclusão; também pode cancelá-la. As demais tarefas continuam acessíveis por "tarefas".
- O botão que deve ser tocado pisca. Clicar numa etapa já feita volta no tempo.
- IA assistiva (D-044): a moradora conta o problema em texto livre ou áudio; a "IA" propõe categoria, lugar e resumo, aponta solicitação parecida e transcreve o áudio. **No simulador a leitura é roteirizada por palavras-chave**, para a demonstração ser previsível; as anotações azuis marcadas "IA" mostram onde ela age. Sem certeza, cai no menu.
- Revisão de 13/12: menu de 3 botões, sem lista de lugares (D-043), foto ou vídeo, resumo para confirmar antes de abrir, imagem de status com os dados, página de status por link ("Ver detalhes"), "ajuda" a qualquer momento (gestão ou Suporte Dômio) e conclusão com confirmação do executor.
- O relógio começa na data local do dispositivo capturada ao abrir a página, às 08:40. O histórico acompanha essa data, preservando os intervalos originais. O tempo avança pelas ações; "Recomeçar" mantém a data capturada na abertura.
- Após consultar "Minhas solicitações", continue por "Nova solicitação" ou "Outros serviços", ou escolha "Encerrar conversa". Após consultar encomendas ou reservas, "Continuar conversa" abre o menu que também oferece "Minhas solicitações"; "Encerrar conversa" fica disponível logo abaixo, sem precisar abrir o menu. Essa opção reaparece na confirmação de uma nova solicitação criada depois da última consulta. Logo após mostrar a listagem, sem novidades, permanecem os três botões de continuidade. O encerramento preserva solicitações, acompanhamentos e avisos; uma nova mensagem retoma o atendimento.
- Depois de confirmar a resolução ou enviar o recado sobre o que falta resolver, Fernanda pode continuar pelo menu ou encerrar a conversa. A solicitação permanece encerrada ou reaberta, respectivamente, e os acompanhamentos são preservados.
- "Anotações" mostra o que é mensagem modelo da Meta, hipótese e imagem ilustrativa. "Recomeçar" volta ao início.

## Validação dos fluxos

Execute `node --test tests/*.test.cjs` para verificar o relógio, a conclusão das tarefas e a troca entre personas.
Na interface, percorra as seis etapas e confira o guia ao concluir sem registro ou com texto, áudio ou foto.
Os botões usados e substituídos permanecem visíveis e desativados; escreva "tarefas" para acessar as outras tarefas abertas, inclusive durante uma conclusão.
Ao selecionar outra tarefa, o registro de conclusão ainda não enviado é descartado.

## Estrutura

`js/engine.js` regras e textos das mensagens · `js/data.js` condomínio, casos e conversas fictícias · `js/ui.js` etapas e telas · `css/style.css` visual.

## Publicação no GitHub Pages

Endereço: https://jugis-team.github.io/domio-simulador/

- Repositório: `JuGis-Team/domio-simulador`.
- Em **Settings → Pages**, a origem é **Deploy from a branch**, branch `main`, pasta `/ (root)`.
- A publicação é automática após cada push na `main`. Não há instalação de dependências nem build.
- O arquivo `.nojekyll` permite servir os arquivos estáticos sem processamento pelo Jekyll.
- Antes de publicar alterações, abra `index.html` e percorra as seis etapas da simulação.

O protótipo não utiliza backend, banco de dados, WhatsApp real ou IA real. Um domínio personalizado poderá ser configurado posteriormente.
