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

## Navegação do painel

- Solicitações mantém a listagem, os filtros e os detalhes. Voltar de Condomínio ou Perfil preserva o filtro selecionado.
- Condomínio reúne Dados gerais, Unidades, Moradores e Equipe. Dados gerais permite editar identificação e endereço, com validação, cancelamento e confirmação antes de descartar alterações ao sair da tela. Os totais de torres e unidades são informativos. Unidades permite cadastrar e editar identificação, torre e andar, com busca, filtro por torre e confirmação antes de sair com alterações. Moradores permite cadastrar e editar nome, unidade, tipo (Proprietário ou Inquilino, com padrão Proprietário), WhatsApp e e-mail opcionais. Equipe lista os dois profissionais existentes e permite editar nome, WhatsApp e e-mail, com cargo e área informativos. Os contatos são opcionais; WhatsApp não pode se repetir entre os profissionais. Salvar retorna à listagem com toast de atualização. O cadastro começa somente com Fernanda, sem acrescentar outras personas à conversa.
- O sidebar separa Solicitações, Encomendas e Relatórios do grupo expansível Condomínio. Encomendas e Relatórios permanecem desativados e identificados como Em breve. No rodapé, Síndico / Minha conta abre Meu perfil e Sair; o menu fecha por clique fora, Esc, escolha de destino ou troca de persona.
- Meu perfil permite editar nome, e-mail e WhatsApp e simular uma alteração de senha; Sair fica no menu da conta. A saída é local à simulação: oculta imediatamente o painel e suas notificações, preserva os atendimentos, mostra um loading de 700 ms e então apresenta o formulário de reentrada. O simulador continua iniciando com o painel liberado. Não há autenticação real.
- Em telas de até 640 px, o ícone de menu abre a navegação em um painel sobreposto pela direita. O painel fecha ao escolher um destino, pelo botão de fechar, pelo fundo ou pela tecla Esc. A navegação manual cancela a troca automática de persona pendente.
- Ao salvar Dados gerais, um toast compacto confirma a atualização por três segundos, com entrada e saída suaves. Fica no canto inferior direito do painel no desktop e centralizado na parte inferior em telas de até 640 px. Não desloca o conteúdo nem muda o foco; outro salvamento reinicia o aviso sem empilhar mensagens. Sair ou Recomeçar cancela o aviso e seus temporizadores.
- O cadastro de Unidades começa com os apartamentos já citados no simulador e a unidade 84B, sem inferir andares. A quantidade cadastrada é exibida separadamente das 216 unidades informadas. As torres disponíveis são A e B. Os cadastros ficam em memória: navegar preserva os dados; Recomeçar ou recarregar restaura os valores iniciais. Mensagens e solicitações anteriores mantêm as identificações históricas.
- Moradores mantém um vínculo por pessoa e permite vários moradores na mesma unidade. A referência usa o identificador estável da unidade e acompanha mudanças na identificação e torre. WhatsApp é validado por formato e não pode se repetir entre moradores; e-mail é validado quando preenchido, sem envio ou verificação externa. Os dados ficam em memória e são restaurados ao recarregar ou Recomeçar. Novas solicitações de Fernanda usam a unidade vinculada; o histórico já registrado é preservado.
- Os dados gerais salvos ficam em memória e atualizam sidebar, cabeçalho, Perfil, acompanhamento e novas mensagens. O histórico já enviado é preservado. Trocar de tela, sair e entrar no painel ou rever etapas mantém os dados salvos; Recomeçar ou recarregar restaura os dados iniciais. O endereço não utiliza consulta externa de CEP.
- A navegação e o acesso ao painel ficam somente em memória, sem gravação em localStorage ou sessionStorage. Trocar de persona ou rever uma etapa não desfaz a saída. Recarregar a página ou Recomeçar restaura o acesso inicial. A preferência já existente de recolhimento do guia continua independente desses dados.

Os formulários de Unidades e Moradores não possuem botão “Voltar para” a listagem. Use Cancelar para sair da edição ou o sidebar para navegar. Equipe segue o mesmo padrão, sem botão de voltar para a listagem.

## Validação dos fluxos

Execute `node --test tests/*.test.cjs` para verificar o relógio, a conclusão das tarefas e a troca entre personas.
Na interface, percorra as seis etapas e confira o guia ao concluir sem registro ou com texto, áudio ou foto.
Os botões usados e substituídos permanecem visíveis e desativados; escreva "tarefas" para acessar as outras tarefas abertas, inclusive durante uma conclusão.
Ao selecionar outra tarefa, o registro de conclusão ainda não enviado é descartado.

## Estrutura

- `js/engine.js`: regras e textos das mensagens; `js/data.js`: condomínio, casos e conversas fictícias.
- `js/*-settings.js`: cadastros e validações em memória.
- `js/ui.js`: coordenação das etapas, conversas, eventos e atualização da interface.
- `js/panel-requests.js`: lista, indicadores, filtros e detalhe das solicitações. Recebe o estado atual a cada renderização; ao visualizar como síndico, consome os destaques já exibidos.
- `js/panel-navigation.js`: navegação e páginas de Condomínio e Perfil; `js/panel-fields.js` e `js/panel-select.js`: controles compartilhados.

Os estilos são carregados nesta ordem em `index.html`:

1. `css/style.css`: base, introdução e cabeçalho.
2. `css/conversation.css`: celular, mensagens e folhas da conversa.
3. `css/panel.css`: estrutura do navegador, listagem e detalhe das solicitações.
4. `css/simulation.css`: etapas, guia, regras responsivas compartilhadas e complementos da conversa.
5. `css/design-system.css`: fontes, tokens e aplicação do DS Domus aos componentes.
6. `css/workspace.css`: disposição da área de simulação, guia recolhível e troca de personas.
7. `css/panel-navigation.css`: navegação, cadastros e controles do painel.

Essa sequência preserva a cascata anterior, incluindo as sobrescritas do DS Domus e da área de simulação. Não ordenar esses arquivos alfabeticamente nem mover regras entre camadas sem conferir os efeitos nos componentes. Todos permanecem na pasta `css`, preservando os caminhos relativos de fontes e imagens.

## Publicação no GitHub Pages

Endereço: https://jugis-team.github.io/domio-simulador/

- Repositório: `JuGis-Team/domio-simulador`.
- Em **Settings → Pages**, a origem é **Deploy from a branch**, branch `main`, pasta `/ (root)`.
- A publicação é automática após cada push na `main`. Não há instalação de dependências nem build.
- O arquivo `.nojekyll` permite servir os arquivos estáticos sem processamento pelo Jekyll.
- Antes de publicar alterações, abra `index.html` e percorra as seis etapas da simulação.

O protótipo não utiliza backend, banco de dados, WhatsApp real ou IA real. Um domínio personalizado poderá ser configurado posteriormente.

Os cadastros de Condomínio, Unidades e Moradores compartilham os campos de `js/panel-fields.js`, incluindo rótulos, seleção, atributos de acessibilidade e mensagens de erro. Os selects reutilizam os tokens do DS Domus, com seta própria e estados de foco, hover e erro.

A lista aberta dos selects é compartilhada por `js/panel-select.js` e usa o DS Domus. Setas e Home/End navegam; Enter ou espaço confirmam; Esc ou Tab fecham sem confirmar. A digitação localiza opções pelo início do texto. Clique fora fecha a lista. A seleção mantém os eventos change utilizados pelos cadastros e filtros, com foco devolvido ao campo após a atualização.

Os dados da Equipe ficam apenas em memória em `js/staff-settings.js`. Os nomes fictícios iniciais são João (Zelador) e Marcos (Porteiro). A edição não muda ids, cargos, áreas, encaminhamentos ou históricos; as conversas continuam identificadas por cargo. Navegar ou rever etapas mantém os dados salvos; Recomeçar ou recarregar restaura a base inicial. Login, senha e permissões não fazem parte deste cadastro.

Equipe também permite cadastrar profissionais administrativos com nome e cargo obrigatórios e contatos opcionais. Esses registros podem ser editados e não geram conversas, encaminhamentos ou novas opções de responsável. Zelador e Porteiro permanecem os únicos responsáveis interativos. A listagem identifica os novos registros como Cadastro administrativo. Cancelar e a confirmação de descarte preservam os dados; Recomeçar ou recarregar restaura apenas os dois registros iniciais.

O login após Sair usa a identificação Dômio · Painel de gestão e dados apenas em memória, no módulo `js/panel-login.js`. Os campos aparecem preenchidos e podem ser alterados ou apagados. Entrar novamente não valida os valores e volta a Solicitações preservando o filtro e os cadastros. Sair e Recomeçar limpam o formulário; o fim do loading de saída preenche os campos novamente. Não há Lembrar meu acesso. Esqueci a senha apresenta orientação para procurar a administradora, sem enviar e-mail. Recomeçar cancela o loading pendente e restaura o fluxo inicial liberado.
