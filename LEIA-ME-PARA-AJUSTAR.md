# Simulador do Dômio · guia para ajustar

Este pacote é o código completo do simulador do Dômio (entrega P04, FIAP Startup One).
Versão publicada: https://jugis-team.github.io/domio-simulador/

Se você vai pedir ajustes para uma IA (Claude, ChatGPT, Cursor etc.), **mande este arquivo junto** e peça para ela ler antes de mexer.

## O que é

Protótipo navegável, guiado por 6 etapas, de uma solicitação de condomínio do começo ao fim:
a moradora avisa um vazamento pelo WhatsApp, o zelador recebe e resolve pelo WhatsApp, e o síndico acompanha tudo num painel web.
Tudo é simulado no navegador: não há servidor, banco de dados, WhatsApp de verdade nem IA de verdade.

## Como abrir

Dois cliques em `index.html` (Chrome ou Safari). Não precisa instalar nada nem de internet.
Depois de mudar um arquivo, recarregue a página (Cmd+Shift+R no Mac).

## Onde fica cada coisa

| Arquivo          | O que tem                                                                                                                  | Mexa aqui para…                                      |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `js/engine.js`   | regras do bot e **todos os textos das mensagens** do WhatsApp; leitura "IA" por palavras-chave; prazos; dúvidas; conclusão | mudar o que o bot fala, botões, fluxo das conversas  |
| `js/data.js`     | condomínio fictício, solicitações e conversas que já existem quando o simulador abre                                       | mudar casos, apartamentos, datas, fotos ilustrativas |
| `js/ui.js`       | as 6 etapas, as abas, o guia lateral ("O que fazer agora") e a coordenação da interface                                      | mudar textos do guia, etapas                         |
| `css/*.css`      | estilos separados por responsabilidade; ordem de carregamento e responsabilidades descritas no README                       | mudar aparência                                      |
| `index.html`     | estrutura da página e tela de abertura                                                                                     | mudar a introdução e a barra do topo                 |
| `img/`, `fonts/` | logo, símbolo e a fonte Plus Jakarta Sans (licença OFL junto)                                                              | trocar logo                                          |

A lista e o detalhe das solicitações ficam em `js/panel-requests.js`. A navegação e os cadastros são renderizados por `js/panel-navigation.js`. O `ui.js` mantém os eventos e a coordenação com a simulação. Consulte a seção Estrutura do README antes de alterar os estilos; a ordem dos arquivos CSS em `index.html` preserva a cascata atual.

Detalhes técnicos para a IA: JavaScript puro, sem framework e sem build, em scripts clássicos (funciona aberto direto do arquivo). O estado muda só por `Domio.reduce(state, action)`, que é determinístico; a tela é redesenhada a cada ação. A etapa atual é derivada do status da solicitação. O objeto global é `window.Domio`.

## Regras do projeto (não quebrar)

1. **Cargo, nunca nome de pessoa.** Telas, botões e mensagens falam Moradora, Zelador, Porteiro, Síndico (iniciais MO, ZE, PO, SI). Nada de "Seu João".
2. **Visual do DS Domus**: roxo `#7C3AED`, fonte Plus Jakarta Sans, logo "Ô meio lilás", selos de status do DS. Evitar visual com cara de IA (gradiente chamativo, marca-texto colorido em título, emoji demais).
3. **Limites reais do WhatsApp**: no máximo 3 botões por mensagem, com até 20 caracteres cada; listas com até 10 itens; fora da janela de 24 h só vale mensagem modelo (template). Se um ajuste pede mais botões, use lista ou texto.
4. **O bot nunca deixa a pessoa sem saída**: toda mensagem que espera ação tem um botão para seguir, e texto livre é entendido ou respondido dizendo as opções.
5. **IA sempre com confirmação**: ela sugere (categoria, lugar, resumo, transcrição de áudio) e a pessoa confere. No simulador a IA é roteirizada e isso aparece nas Anotações.
6. **Nenhum dado pessoal**: o simulador não pede nem guarda dado de quem testa. Condomínio e pessoas são fictícios.
7. **Não apresentar como validação**: é protótipo, não resultado de teste com usuários.
8. Textos sem travessão (—). Use vírgula, dois-pontos ou ponto.

## Decisões que já estão no simulador

- Pedido vai direto para quem executa pela categoria (manutenção → zelador; barulho → porteiro); "Outro assunto" passa pelo síndico.
- A moradora descreve o problema e onde é em texto livre ou áudio; não existe lista de lugares.
- Resumo "Entendi assim" para confirmar antes de abrir; aviso de solicitação parecida já aberta.
- Prazo do zelador: Hoje · Amanhã · Outro prazo (escreve "5 dias", "18/12"); confirma antes de avisar a moradora; prazo acima de 7 dias avisa o síndico.
- "Tenho uma dúvida": o zelador pergunta e o Dômio leva a pergunta para a moradora e traz a resposta.
- Conclusão: Enviar foto · Escrever o que fez · Só concluir, com confirmação antes de avisar a moradora; a moradora confirma se resolveu ou reabre.
- Várias tarefas: toda mensagem diz número e assunto; resumo diário às 8h; "tarefas" abre a lista.
- Aviso de novidade igual nas três abas: contador verde no canto.

## Como pedir um ajuste para a IA

Exemplo de pedido:

> Leia o LEIA-ME-PARA-AJUSTAR.md. No simulador, quero que [o que mudar] na tela do [Moradora / Zelador / Síndico], na etapa [1 a 6]. Mantenha as regras do projeto. Depois diga quais arquivos mudou e como eu testo.

Para testar, abra o `index.html` e faça o roteiro inteiro (botão "Recomeçar" no topo).
Se algo quebrar, o navegador mostra o erro em: botão direito → Inspecionar → Console.

## Publicar a versão nova

Quem tem acesso de escrita ao repositório **JuGis-Team/domio-simulador**: envie as alterações para a branch `main`. O GitHub Pages publica automaticamente os arquivos da raiz. Acompanhe a publicação na aba **Actions** e confira o endereço acima. Não é necessário instalar dependências nem executar build.
Se mais de uma pessoa ajustar, combinem quem junta as mudanças antes de publicar, para uma não apagar a da outra.
