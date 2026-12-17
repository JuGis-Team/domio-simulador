const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function setup() {
   let sequence = 0;
   let now = 0;
   let width = 1280;
   const dueTimes = new Map();
   const timers = new Map();
   const elements = new Map();
   const storageReads = [];
   let focused = null;
   const document = {
      body: { classList: { toggle() {} } },
      getElementById: () => null,
      querySelectorAll: () => [],
      addEventListener() {},
      querySelector(selector) {
         if (!elements.has(selector)) {
            const classes = new Set();
            elements.set(selector, {
               innerHTML: "",
               textContent: "",
               dataset: {},
               scrollTop: 0,
               focus() {
                  focused = selector;
               },
               classList: {
                  toggle(name, active) {
                     if (active) {
                        classes.add(name);
                     } else {
                        classes.delete(name);
                     }
                  },
                  contains: (name) => classes.has(name),
               },
               querySelector: (child) =>
                  document.querySelector(selector + " " + child),
            });
         }
         return elements.get(selector);
      },
   };
   const context = vm.createContext({
      window: {
         matchMedia: (query) => ({
            matches: query.includes("min-width")
               ? width >= 641 && width <= 980
               : width <= 640,
         }),
      },
      document,
      localStorage: {
         getItem(key) {
            storageReads.push(key);
            return null;
         },
         setItem() {
            assert.fail("A navegação não deve gravar dados no navegador.");
         },
      },
      sessionStorage: {
         getItem() {
            assert.fail("A navegação não deve ler sessionStorage.");
         },
         setItem() {
            assert.fail("A navegação não deve gravar sessionStorage.");
         },
      },
      performance: { now: () => now },
      setTimeout(callback, delay = 0) {
         const id = ++sequence;
         timers.set(id, callback);
         dueTimes.set(id, now + delay);
         return id;
      },
      clearTimeout(id) {
         timers.delete(id);
         dueTimes.delete(id);
      },
   });
   for (const file of [
      "engine.js",
      "condo-settings.js",
      "data.js",
      "unit-settings.js",
      "resident-settings.js",
      "staff-settings.js",
      "panel-fields.js",
      "panel-select.js",
      "panel-login.js",
      "profile-settings.js",
      "panel-navigation.js",
      "panel-requests.js",
   ]) {
      vm.runInContext(
         fs.readFileSync(path.join(__dirname, "../js", file), "utf8"),
         context,
      );
   }
   const source = fs.readFileSync(path.join(__dirname, "../js/ui.js"), "utf8");
   vm.runInContext(
      source.replace(
         'document.addEventListener("DOMContentLoaded", init);',
         "window.testUi = { boot, restart, dispatch, switchTab, goStep, navigatePanel, onPanelClick, onCondoInput, onCondoSubmit, onCondoKeydown, dismissPanelAccount, onLayoutResize, renderPanel, handoff, toast, login: () => panelLogin, state: () => S, ui: () => ui }; render = () => { renderPanel(); renderExplain(); }; renderHandoff = () => {};",
      ),
      context,
   );
   const D = context.window.Domio;
   const api = context.window.testUi;
   api.boot();
   api.switchTab("ricardo");
   const click = (attribute, value = "", settle = true) => {
      const dataset = {};
      const key = attribute
         .replace(/^data-/, "")
         .replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
      dataset[key] = value;
      const element = { dataset, classList: { contains: () => false } };
      api.onPanelClick({
         target: {
            closest: (selector) =>
               selector === "[" + attribute + "]" ? element : null,
         },
      });
      // Os testes anteriores percorrem a reentrada pelo formulário real.
      if (settle && api.login().phase === "loading") {
         advance(700);
      }
      if (settle && attribute === "data-panel-login") {
         api.onCondoSubmit({
            target: { matches: (selector) => selector === "[data-login-form]" },
            preventDefault() {},
         });
      }
   };
   const choose = (who, value) => {
      const message = api
         .state()
         .chats[who].findLast((m) => D.canChoose(api.state(), who, m, value));
      assert.ok(message, "Opção disponível: " + value);
      api.dispatch({ type: "user_choice", who, value, msgId: message.id });
   };
   const open = () => {
      api.switchTab("fernanda");
      api.dispatch({ type: "user_text", who: "fernanda", text: "Oi" });
      choose("fernanda", "nova");
      api.dispatch({
         type: "user_text",
         who: "fernanda",
         text: "A tomada do jardim está quebrada",
      });
      choose("fernanda", "fnomedia");
      choose("fernanda", "fopen");
   };
   const advance = (duration) => {
      const target = now + duration;
      while (true) {
         const next = [...dueTimes]
            .filter(([id, at]) => timers.has(id) && at <= target)
            .sort((a, b) => a[1] - b[1])[0];
         if (!next) {
            break;
         }
         now = next[1];
         const callback = timers.get(next[0]);
         timers.delete(next[0]);
         dueTimes.delete(next[0]);
         callback();
      }
      now = target;
   };
   return {
      advance,
      notice: () => document.querySelector("#panel .p-update-slot").innerHTML,
      noticeLeaving: () =>
         document
            .querySelector("#panel .p-update-slot .p-update-toast")
            .classList.contains("is-leaving"),
      D,
      api,
      click,
      choose,
      open,
      storageReads,
      setWidth: (value) => (width = value),
      html: () => document.querySelector("#panel").innerHTML,
      header: () => document.querySelector(".browser-url").textContent,
      guide: () => document.querySelector("#explain").innerHTML,
      timers,
      focused: () => focused,
   };
}

test("menu começa em Solicitações e oferece Condomínio e Perfil separados", () => {
   const { html } = setup();

   const panel = html();

   assert.match(panel, /data-nav="pedidos" aria-current="page"/);
   assert.match(panel, /class="p-condo-section" aria-label="Condomínio"/);
   assert.match(panel, /data-nav="perfil"/);
   assert.match(
      panel,
      /id="condo-navigation" class="p-subnav" aria-label="Cadastros do condomínio">/,
   );
   assert.match(
      panel,
      /data-panel-account aria-controls="panel-account-menu" aria-expanded="false"/,
   );
   assert.ok(panel.indexOf("p-primary-nav") < panel.indexOf("p-condo-section"));
   assert.ok(panel.indexOf("p-condo-section") < panel.indexOf("p-account"));
   assert.equal((panel.match(/class="p-soon">Em breve/g) || []).length, 2);
   assert.match(
      panel,
      /data-panel-menu aria-controls="panel-navigation" aria-expanded="false"/,
   );
   assert.equal((panel.match(/aria-current="page"/g) || []).length, 1);
});

test("ao mudar de celular para tablet, fecha o diálogo e mantém a navegação acessível", () => {
   const { api, click, html, setWidth } = setup();
   setWidth(390);
   click("data-panel-menu");
   assert.equal(api.ui().panel.menuOpen, true);

   setWidth(768);
   api.onLayoutResize();

   assert.equal(api.ui().panel.menuOpen, false);
   assert.doesNotMatch(
      html(),
      /role="dialog" aria-modal="true" aria-label="Menu de navegação"/,
   );
   assert.match(html(), /data-nav="pedidos"/);
});

test("menu móvel apresenta diálogo e pode ser fechado pelo controle de fechar", () => {
   const { api, click, html, focused } = setup();

   click("data-panel-menu");

   assert.equal(api.ui().panel.menuOpen, true);
   assert.match(
      html(),
      /role="dialog" aria-modal="true" aria-label="Menu de navegação"/,
   );
   assert.match(html(), /class="p-menu-backdrop" data-panel-menu-close/);
   assert.equal(focused(), "#panel #panel-navigation [data-panel-menu-close]");

   click("data-panel-menu-close");

   assert.equal(api.ui().panel.menuOpen, false);
   assert.doesNotMatch(html(), /class="p-menu-backdrop"/);
   assert.equal(focused(), "#panel [data-panel-menu]");
});

for (const [page, title] of Object.entries({
   geral: "Dados gerais",
   unidades: "Unidades",
   moradores: "Moradores",
   equipe: "Equipe",
})) {
   test(
      "consulta " +
         title +
         " e volta sem perder filtro nem alterar os atendimentos",
      () => {
         const { api, click, html, guide } = setup();
         click("data-filter", "atrasados");
         const state = JSON.stringify(api.state());

         click("data-condo-page", "geral");
         click("data-condo-page", page);

         assert.equal(api.ui().panel.section, "condominio");
         assert.equal(api.ui().panel.page, page);
         assert.match(
            html(),
            new RegExp("<h2>Condomínio · " + title + "</h2>"),
         );
         assert.match(
            html(),
            new RegExp('data-condo-page="' + page + '" aria-current="page"'),
         );
         assert.equal((html().match(/aria-current="page"/g) || []).length, 1);
         assert.doesNotMatch(html(), /class="back"/);
         assert.match(guide(), new RegExp("Condomínio · " + title));
         assert.doesNotMatch(guide(), /data-action="next_day"/);
         assert.equal(JSON.stringify(api.state()), state);

         click("data-nav", "pedidos");

         assert.equal(api.ui().panel.filter, "atrasados");
         assert.equal(api.ui().panel.view, "list");
         assert.match(html(), /<h2>Solicitações<\/h2>/);
         assert.equal(JSON.stringify(api.state()), state);
      },
   );
}

test("Meu perfil permite edição e senha simulada sem botão de saída na tela", () => {
   const { api, click, html, guide } = setup();
   click("data-filter", "concluidos");
   const state = JSON.stringify(api.state());

   click("data-nav", "perfil");

   assert.match(html(), /Dados do meu perfil/);
   assert.match(html(), /Perfil de acesso/);
   assert.doesNotMatch(html(), /class="back"/);
   assert.doesNotMatch(html(), /data-panel-logout>Sair/);
   assert.match(html(), /data-profile-edit/);
   assert.match(html(), /data-profile-password/);
   click("data-profile-edit");
   assert.match(html(), /data-profile-form/);
   click("data-profile-cancel");
   click("data-profile-password");
   assert.match(html(), /data-profile-password-form/);
   click("data-profile-password-cancel");
   assert.match(html(), /data-nav="perfil" aria-current="page"/);
   assert.match(html(), /Alterar senha/);
   assert.doesNotMatch(html(), /type="password"|<form/);
   assert.match(guide(), /Consulte ou edite seus dados/);
   click("data-nav", "pedidos");
   assert.equal(api.ui().panel.filter, "concluidos");
   assert.equal(JSON.stringify(api.state()), state);
});

test("menu móvel e grupo de Condomínio abrem e fecham com estado acessível", () => {
   const { api, click, html } = setup();

   click("data-panel-menu");

   assert.equal(api.ui().panel.menuOpen, true);
   assert.match(html(), /class="p-nav-menu is-open"/);
   assert.match(
      html(),
      /data-panel-menu aria-controls="panel-navigation" aria-expanded="true"/,
   );
   assert.match(
      html(),
      /data-panel-group aria-controls="condo-navigation" aria-expanded="true"/,
   );
   click("data-panel-group");
   assert.match(html(), /id="condo-navigation" class="p-subnav"[^>]* hidden/);
   click("data-panel-group");
   click("data-condo-page", "moradores");
   assert.equal(api.ui().panel.menuOpen, false);
   assert.equal(api.ui().panel.page, "moradores");
});

test("Moradores apresenta somente Fernanda e não acrescenta personas ou conversas", () => {
   const { api, click, html } = setup();
   const chats = JSON.stringify(api.state().chats);

   click("data-condo-page", "moradores");

   assert.match(html(), /<th scope="row">Fernanda<\/th>/);
   assert.match(html(), /84B · Torre B/);
   assert.equal((html().match(/<tr><th scope="row">/g) || []).length, 1);
   assert.doesNotMatch(html(), /data-tab=|data-chat=|Marcelo|Sônia|Helena/);
   assert.equal(JSON.stringify(api.state().chats), chats);
});

test("detalhe e retorno continuam funcionando depois de consultar o condomínio", () => {
   const { api, click, html } = setup();
   click("data-filter", "todos");
   click("data-condo-page", "geral");

   click("data-case", "124");

   assert.equal(api.ui().panel.section, "pedidos");
   assert.equal(api.ui().panel.view, "case");
   assert.equal(api.ui().panel.num, 124);
   assert.match(html(), /#124/);
   assert.match(html(), /class="back" data-back>← Solicitações/);
   click("data-back");
   assert.equal(api.ui().panel.view, "list");
   assert.equal(api.ui().panel.filter, "todos");
});

test("Sair oculta o painel e bloqueia ações antigas sem apagar solicitações e acompanhamentos", () => {
   const { api, click, html, guide } = setup();
   click("data-filter", "andamento");
   click("data-nav", "perfil");
   const state = JSON.stringify(api.state());

   click("data-panel-logout");

   assert.match(html(), /Você saiu do painel/);
   assert.match(html(), /data-panel-login>Entrar novamente/);
   assert.doesNotMatch(
      html(),
      /data-nav=|data-case=|data-assign|toast-zone|Dados do perfil/,
   );
   assert.match(guide(), /Entrar novamente/);
   for (const [attribute, value] of [
      ["data-nav", "condominio"],
      ["data-case", "124"],
      ["data-assign", ""],
      ["data-filter", "todos"],
   ]) {
      click(attribute, value);
      assert.match(html(), /Você saiu do painel/);
   }
   api.navigatePanel("perfil");
   api.toast("Mensagem de atendimento", 124);
   api.renderPanel();
   assert.match(html(), /Você saiu do painel/);
   assert.equal(api.ui().toasts.length, 0);
   assert.equal(JSON.stringify(api.state()), state);

   click("data-panel-login");

   assert.match(html(), /<h2>Solicitações<\/h2>/);
   assert.equal(api.ui().panel.filter, "andamento");
   assert.equal(JSON.stringify(api.state()), state);
});

test("navegação manual cancela a troca automática pendente sem avançar o relógio", () => {
   const { api, click, open, timers, html } = setup();
   open();
   assert.ok(api.ui().transition);
   const state = JSON.stringify(api.state());
   api.ui().tab = "ricardo";

   click("data-condo-page", "geral");
   for (const callback of [...timers.values()]) callback();

   assert.equal(api.ui().transition, null);
   assert.equal(api.ui().tab, "ricardo");
   assert.equal(api.ui().panel.section, "condominio");
   assert.match(html(), /Condomínio · Dados gerais/);
   assert.equal(JSON.stringify(api.state()), state);
});

test("sair não é revertido ao trocar de persona ou rever uma etapa; recomeçar restaura o acesso", () => {
   const { api, click, open, html } = setup();
   open();
   api.switchTab("ricardo");
   click("data-panel-logout");

   api.switchTab("fernanda");
   api.switchTab("ricardo");
   api.goStep(1);
   api.switchTab("ricardo");

   assert.match(html(), /Você saiu do painel/);
   api.restart();
   api.switchTab("ricardo");
   assert.match(html(), /<h2>Solicitações<\/h2>/);
   assert.equal(api.ui().panel.filter, "abertos");
});

test("destinos, páginas e filtros inválidos não alteram a navegação", () => {
   const { api, click } = setup();
   const panel = JSON.stringify(api.ui().panel);

   click("data-nav", "inexistente");
   for (const value of ["inexistente", "__proto__", "constructor"]) {
      click("data-condo-page", value);
      click("data-filter", value);
   }
   api.navigatePanel("condominio", "inexistente");

   assert.equal(JSON.stringify(api.ui().panel), panel);
});

test("acesso e navegação não persistem no navegador e uma nova abertura restaura o início", () => {
   const first = setup();
   first.click("data-nav", "perfil");
   first.click("data-panel-logout");
   assert.match(first.html(), /Você saiu do painel/);

   const reopened = setup();

   assert.match(reopened.html(), /<h2>Solicitações<\/h2>/);
   assert.equal(reopened.api.ui().panel.filter, "abertos");
   assert.deepEqual(first.storageReads, ["domio-guia"]);
   assert.deepEqual(reopened.storageReads, ["domio-guia"]);
});

test("Minha conta abre as opções sem navegar e fecha ao tocar novamente", () => {
   const { api, click, html, focused } = setup();
   const state = JSON.stringify(api.state());

   click("data-panel-account");

   assert.equal(api.ui().panel.accountOpen, true);
   assert.match(
      html(),
      /data-panel-account aria-controls="panel-account-menu" aria-expanded="true"/,
   );
   assert.doesNotMatch(html(), /id="panel-account-menu"[^>]* hidden/);
   assert.match(html(), /Meu perfil/);
   assert.equal(focused(), "#panel #panel-account-menu [data-nav]");
   assert.equal(api.ui().panel.section, undefined);
   assert.equal(JSON.stringify(api.state()), state);

   click("data-panel-account");

   assert.equal(api.ui().panel.accountOpen, false);
   assert.match(html(), /id="panel-account-menu"[^>]* hidden/);
   assert.equal(focused(), "#panel [data-panel-account]");
});

test("Meu perfil abre pelo menu da conta e preserva o filtro das solicitações", () => {
   const { api, click, html } = setup();
   click("data-filter", "atrasados");
   click("data-panel-account");
   const state = JSON.stringify(api.state());

   click("data-nav", "perfil");

   assert.equal(api.ui().panel.accountOpen, false);
   assert.match(html(), /Dados do meu perfil/);
   assert.equal(JSON.stringify(api.state()), state);
   click("data-nav", "pedidos");
   assert.equal(api.ui().panel.filter, "atrasados");
});

test("Sair pelo menu da conta encerra o acesso sem precisar abrir Perfil", () => {
   const { api, click, html } = setup();
   const state = JSON.stringify(api.state());
   click("data-panel-account");

   click("data-panel-logout");

   assert.equal(api.ui().panel.accountOpen, false);
   assert.match(html(), /Você saiu do painel/);
   assert.equal(JSON.stringify(api.state()), state);
   click("data-panel-login");
   assert.match(html(), /<h2>Solicitações<\/h2>/);
   assert.equal(JSON.stringify(api.state()), state);
});

test("Esc fecha Minha conta e devolve o foco ao acionador", () => {
   const { api, click, focused } = setup();
   click("data-panel-account");
   let prevented = false;

   const handled = api.dismissPanelAccount({
      type: "keydown",
      key: "Escape",
      preventDefault() {
         prevented = true;
      },
   });

   assert.equal(handled, true);
   assert.equal(api.ui().panel.accountOpen, false);
   assert.equal(prevented, true);
   assert.equal(focused(), "#panel [data-panel-account]");
});

test("clique interno mantém Minha conta aberta e clique externo a fecha", () => {
   const { api, click } = setup();
   click("data-panel-account");
   const state = JSON.stringify(api.state());

   api.dismissPanelAccount({ type: "click", target: { closest: () => ({}) } });

   assert.equal(api.ui().panel.accountOpen, true);
   api.dismissPanelAccount({ type: "click", target: { closest: () => null } });
   assert.equal(api.ui().panel.accountOpen, false);
   assert.equal(JSON.stringify(api.state()), state);
});

test("trocar de persona ou recolher o menu móvel fecha Minha conta", () => {
   const { api, click } = setup();
   click("data-panel-account");

   api.switchTab("fernanda");

   assert.equal(api.ui().panel.accountOpen, false);
   api.switchTab("ricardo");
   click("data-panel-menu");
   click("data-panel-account");
   click("data-panel-menu");
   assert.equal(api.ui().panel.accountOpen, false);
   assert.equal(api.ui().panel.menuOpen, false);
});

function editCondo(context, values) {
   context.click("data-condo-page", "geral");
   context.click("data-condo-edit");
   for (const [name, value] of Object.entries(values)) {
      context.api.onCondoInput({
         target: {
            name,
            value,
            closest: (selector) =>
               selector === "[data-condo-form]" ? {} : null,
         },
      });
   }
}

function saveCondo(context) {
   context.api.onCondoSubmit({
      target: { matches: (selector) => selector === "[data-condo-form]" },
      preventDefault() {},
   });
}

test("salva Dados gerais e atualiza sidebar, cabeçalho e Perfil sem avançar a conversa", () => {
   const context = setup();
   const { D, api, html, click, storageReads } = context;
   const state = JSON.stringify(api.state());
   editCondo(context, {
      nome: "  Condomínio Ipê  ",
      cidade: "Campinas",
      uf: "SP",
      cep: "13000-000",
      numero: "s/n",
   });

   saveCondo(context);

   assert.equal(D.CONDO.nome, "Condomínio Ipê");
   assert.match(context.notice(), /Dados do condomínio atualizados/);
   assert.match(html(), /Condomínio Ipê/);
   assert.equal(context.header(), "Painel Dômio · Condomínio Ipê");
   assert.match(html(), /13000-000/);
   assert.equal(JSON.stringify(api.state()), state);
   click("data-nav", "perfil");
   assert.match(html(), /Condomínio Ipê/);
   assert.match(html(), /E-mail/);
   assert.deepEqual(storageReads, ["domio-guia"]);
});

test("erros de edição preservam rascunho, focam o primeiro campo e não alteram o cadastro", () => {
   const context = setup();
   const { D, api, html, focused } = context;
   const initial = JSON.stringify(D.CONDO);
   editCondo(context, { nome: " ", cep: "123" });

   saveCondo(context);

   assert.match(html(), /aria-invalid="true"/);
   assert.match(html(), /Preencha nome do condomínio/);
   assert.equal(focused(), "#panel #condo-nome");
   assert.equal(D.condoSettings.draft.cep, "123");
   assert.equal(JSON.stringify(D.CONDO), initial);
   api.onCondoInput({
      target: {
         name: "nome",
         value: "Residencial Ipê",
         closest: (selector) => (selector === "[data-condo-form]" ? {} : null),
      },
   });
   api.onCondoInput({
      target: {
         name: "cep",
         value: "",
         closest: (selector) => (selector === "[data-condo-form]" ? {} : null),
      },
   });
   saveCondo(context);
   assert.equal(D.CONDO.nome, "Residencial Ipê");
});

test("cancelar edição descarta o rascunho sem abrir a confirmação de navegação", () => {
   const context = setup();
   const { D, click, html } = context;
   const initial = JSON.stringify(D.CONDO);
   editCondo(context, { nome: "Outro condomínio" });

   click("data-condo-cancel");

   assert.equal(D.condoSettings.draft, null);
   assert.equal(JSON.stringify(D.CONDO), initial);
   assert.doesNotMatch(html(), /role="alertdialog"/);
   assert.match(html(), /Editar dados/);
});

for (const destination of [
   "pedidos",
   "perfil",
   "unidades",
   "persona",
   "sair",
]) {
   test(
      "protege alterações ao navegar para " +
         destination +
         " e permite descartar",
      () => {
         const context = setup();
         const { D, api, click, html } = context;
         editCondo(context, { nome: "Condomínio Ipê" });
         const initial = JSON.stringify(D.CONDO);
         const leave = () => {
            if (destination === "persona") {
               api.switchTab("fernanda");
            } else if (destination === "sair") {
               click("data-panel-logout");
            } else if (destination === "unidades") {
               click("data-condo-page", "unidades");
            } else {
               click("data-nav", destination);
            }
         };

         leave();

         assert.match(html(), /role="alertdialog"/);
         assert.equal(api.ui().tab, "ricardo");
         assert.equal(D.condoSettings.draft.nome, "Condomínio Ipê");
         click("data-condo-stay");
         assert.doesNotMatch(html(), /role="alertdialog"/);
         assert.equal(D.condoSettings.draft.nome, "Condomínio Ipê");
         leave();
         click("data-condo-discard");
         assert.equal(D.condoSettings.draft, null);
         assert.equal(JSON.stringify(D.CONDO), initial);
         if (destination === "persona") {
            assert.equal(api.ui().tab, "fernanda");
         } else if (destination === "sair") {
            assert.match(html(), /Você saiu do painel/);
         } else if (destination === "unidades") {
            assert.equal(api.ui().panel.page, "unidades");
         } else {
            assert.equal(api.ui().panel.section, destination);
         }
      },
   );
}

test("Esc mantém a edição e navegação sem alterações sai sem diálogo", () => {
   const context = setup();
   const { D, api, click, html, focused } = context;
   editCondo(context, { nome: "Condomínio Ipê" });
   click("data-nav", "perfil");

   api.onCondoKeydown({ key: "Escape", preventDefault() {} });

   assert.doesNotMatch(html(), /role="alertdialog"/);
   assert.equal(D.condoSettings.draft.nome, "Condomínio Ipê");
   assert.equal(focused(), "#panel #condo-nome");
   click("data-condo-cancel");
   click("data-condo-edit");
   click("data-nav", "perfil");
   assert.equal(api.ui().panel.section, "perfil");
   assert.equal(D.condoSettings.draft, null);
});

test("dados salvos resistem à navegação e ao retorno de etapa; Recomeçar restaura a base", () => {
   const context = setup();
   const { D, api, open, click } = context;
   open();
   api.switchTab("ricardo");
   editCondo(context, { nome: "Condomínio Ipê" });
   saveCondo(context);

   api.goStep(1);

   assert.equal(D.CONDO.nome, "Condomínio Ipê");
   api.switchTab("ricardo");
   click("data-panel-logout");
   click("data-panel-login");
   assert.equal(D.CONDO.nome, "Condomínio Ipê");
   api.restart();
   assert.equal(D.CONDO.nome, "Residencial Parque das Acácias");
   assert.equal(D.condoSettings.draft, null);
});

test("rever uma etapa também protege o rascunho e permite descartá-lo", () => {
   const context = setup();
   const { D, api, open, click, html } = context;
   open();
   api.switchTab("ricardo");
   editCondo(context, { nome: "Condomínio Ipê" });

   api.goStep(1);

   assert.match(html(), /role="alertdialog"/);
   assert.equal(api.ui().step, 2);
   click("data-condo-discard");
   assert.equal(api.ui().step, 1);
   assert.equal(D.CONDO.nome, "Residencial Parque das Acácias");
});

test("redesenhar o painel mantém o texto digitado e escapa o conteúdo salvo", () => {
   const context = setup();
   const { D, api, html } = context;
   const name = '<img src=x onerror="alert(1)">';
   editCondo(context, { nome: name });

   api.renderPanel();

   assert.equal(D.condoSettings.draft.nome, name);
   assert.match(html(), /&lt;img src=x/);
   saveCondo(context);
   assert.match(html(), /&lt;img src=x/);
   assert.doesNotMatch(html(), /<img src=x/);
   assert.equal(context.header(), "Painel Dômio · " + name);
});

test("Dados gerais não oferece nem salva Complemento na consulta ou na edição", () => {
   const context = setup();
   const { D, click, html } = context;
   click("data-condo-page", "geral");
   assert.doesNotMatch(html(), /Complemento|condo-complemento/);

   editCondo(context, { nome: "Condomínio Ipê", complemento: "Bloco térreo" });

   assert.doesNotMatch(html(), /Complemento|condo-complemento/);
   assert.equal(Object.hasOwn(D.condoSettings.draft, "complemento"), false);
   saveCondo(context);
   assert.equal(D.CONDO.nome, "Condomínio Ipê");
   assert.equal(Object.hasOwn(D.CONDO, "complemento"), false);
   assert.doesNotMatch(html(), /Complemento|condo-complemento/);
});

test("toast de atualização fica fora do conteúdo e desaparece sem redesenhar o formulário", () => {
   const context = setup();
   const { D, click, api, html, notice, advance, noticeLeaving, focused } =
      context;
   editCondo(context, { nome: "Condomínio Ipê" });
   saveCondo(context);
   assert.match(notice(), /Dados do condomínio atualizados/);
   assert.match(html(), /role="status" aria-live="polite" aria-atomic="true"/);
   assert.doesNotMatch(html(), /p-feedback/);
   click("data-condo-edit");
   api.onCondoInput({
      target: {
         name: "cidade",
         value: "Campinas",
         closest: (selector) => (selector === "[data-condo-form]" ? {} : null),
      },
   });
   const content = html();
   const focus = focused();

   advance(2999);

   assert.notEqual(notice(), "");
   assert.equal(noticeLeaving(), false);
   advance(1);
   assert.equal(noticeLeaving(), true);
   advance(180);
   assert.equal(notice(), "");
   assert.equal(html(), content);
   assert.equal(focused(), focus);
   assert.equal(D.condoSettings.draft.cidade, "Campinas");
});

test("outro salvamento reutiliza o toast e reinicia os três segundos", () => {
   const context = setup();
   const { click, api, advance, notice, noticeLeaving } = context;
   editCondo(context, { nome: "Condomínio Ipê" });
   saveCondo(context);
   advance(1000);
   click("data-condo-edit");
   api.onCondoInput({
      target: {
         name: "cidade",
         value: "Campinas",
         closest: (selector) => (selector === "[data-condo-form]" ? {} : null),
      },
   });

   saveCondo(context);
   advance(2000);

   assert.equal((notice().match(/class="p-update-toast"/g) || []).length, 1);
   assert.equal(noticeLeaving(), false);
   advance(1000);
   assert.equal(noticeLeaving(), true);
   advance(180);
   assert.equal(notice(), "");
});

test("salvamento inválido e cancelamento não exibem toast de sucesso", () => {
   const context = setup();
   const { click, notice, advance } = context;
   editCondo(context, { nome: "" });

   saveCondo(context);

   assert.equal(notice(), "");
   click("data-condo-cancel");
   advance(4000);
   assert.equal(notice(), "");
});

for (const action of ["sair", "recomeçar"]) {
   test(
      action +
         " cancela o aviso e impede que um temporizador antigo o restaure",
      () => {
         const context = setup();
         const { api, click, advance, notice, html } = context;
         editCondo(context, { nome: "Condomínio Ipê" });
         saveCondo(context);
         advance(3000);

         if (action === "sair") {
            click("data-panel-logout");
            assert.doesNotMatch(
               html(),
               /p-update-slot|Dados do condomínio atualizados/,
            );
            click("data-panel-login");
         } else {
            api.restart();
         }
         advance(5000);

         assert.equal(notice(), "");
      },
   );
}

function editUnit(context, values, id = null) {
   context.click("data-condo-page", "unidades");
   context.click(id ? "data-unit-edit" : "data-unit-new", id || "");
   for (const [name, value] of Object.entries(values)) {
      context.api.onCondoInput({
         target: {
            name,
            value,
            closest: (selector) =>
               selector === "[data-unit-form]" ? {} : null,
         },
      });
   }
}

function saveUnit(context) {
   context.api.onCondoSubmit({
      target: { matches: (selector) => selector === "[data-unit-form]" },
      preventDefault() {},
   });
}

test("Unidades separa cadastradas do total informado, cadastra e preserva filtros e atendimentos", () => {
   const context = setup();
   const { D, api, html, click } = context;
   const previous = JSON.stringify(api.state());
   const count = D.unitSettings.units.length;
   click("data-condo-page", "unidades");
   assert.match(html(), /Unidades cadastradas/);
   assert.match(html(), /Total informado do condomínio<\/dt><dd>216/);
   assert.doesNotMatch(html(), /class="back"/);
   api.onCondoInput({
      target: {
         value: "a",
         selectionStart: 1,
         closest: () => null,
         matches: (selector) => selector === "[data-unit-search]",
      },
   });
   api.onCondoInput({
      target: {
         value: "A",
         closest: () => null,
         matches: (selector) => selector === "[data-unit-tower]",
      },
   });

   editUnit(context, { identificacao: "Nova A", torre: "A", andar: "Térreo" });
   assert.doesNotMatch(html(), /data-unit-back|Voltar para Unidades/);
   saveUnit(context);

   assert.equal(D.unitSettings.units.length, count + 1);
   assert.equal(D.CONDO.unidades, 216);
   assert.equal(api.ui().panel.unitSearch, "a");
   assert.equal(api.ui().panel.unitTower, "A");
   assert.match(html(), /Nova A/);
   assert.match(context.notice(), /Unidade cadastrada/);
   assert.doesNotMatch(html(), /data-unit-back/);
   assert.equal(JSON.stringify(api.state()), previous);
});

test("erro de unidade preserva rascunho e edição salva sem duplicar", () => {
   const context = setup();
   const { D, html } = context;
   const unit = D.unitSettings.units[0];
   const count = D.unitSettings.units.length;
   editUnit(context, { identificacao: "", torre: "C" }, unit.id);

   saveUnit(context);

   assert.match(html(), /aria-invalid="true"/);
   assert.equal(context.focused(), "#panel #unit-identificacao");
   assert.equal(D.unitSettings.draft.torre, "C");
   D.unitSettings.update("identificacao", "Unidade editada");
   D.unitSettings.update("torre", "A");
   saveUnit(context);
   assert.equal(D.unitSettings.units.length, count);
   assert.equal(
      D.unitSettings.units.find((u) => u.id === unit.id).identificacao,
      "Unidade editada",
   );
   assert.match(context.notice(), /Unidade atualizada/);
});

for (const destination of [
   "menu",
   "perfil",
   "unidades",
   "persona",
   "sair",
   "solicitação",
]) {
   test("protege rascunho de unidade ao sair por " + destination, () => {
      const context = setup();
      const { D, api, html, click } = context;
      editUnit(context, { identificacao: "Não salvar", torre: "A" });
      const leave = () => {
         if (destination === "menu") {
            click("data-nav", "pedidos");
         }
         if (destination === "perfil") {
            click("data-nav", "perfil");
         }
         if (destination === "unidades") {
            click("data-condo-page", "unidades");
         }
         if (destination === "persona") {
            api.switchTab("fernanda");
         }
         if (destination === "sair") {
            click("data-panel-logout");
         }
         if (destination === "solicitação") {
            click("data-case", "124");
         }
      };

      leave();

      assert.match(html(), /role="alertdialog"/);
      click("data-condo-stay");
      assert.equal(D.unitSettings.draft.identificacao, "Não salvar");
      assert.equal(context.focused(), "#panel #unit-identificacao");
      leave();
      api.onCondoKeydown({ key: "Escape", preventDefault() {} });
      assert.equal(D.unitSettings.draft.identificacao, "Não salvar");
      leave();
      click("data-condo-discard");
      assert.equal(D.unitSettings.draft, null);
      assert.ok(
         D.unitSettings.units.every((u) => u.identificacao !== "Não salvar"),
      );
      assert.doesNotMatch(html(), /role="alertdialog"/);
   });
}

test("unidade vazia cancela sem confirmação; Cancelar descarta e Recomeçar restaura cadastros", () => {
   const context = setup();
   const { D, api, html, click } = context;
   const count = D.unitSettings.units.length;
   editUnit(context, {});
   click("data-unit-cancel");
   assert.equal(D.unitSettings.draft, null);
   assert.doesNotMatch(html(), /role="alertdialog"/);
   editUnit(context, { identificacao: "Descartar" });
   click("data-unit-cancel");
   assert.equal(D.unitSettings.draft, null);
   assert.doesNotMatch(html(), /role="alertdialog"/);
   editUnit(context, { identificacao: "Nova", torre: "B" });
   saveUnit(context);
   click("data-nav", "perfil");
   assert.equal(D.unitSettings.units.length, count + 1);

   api.restart();

   assert.equal(D.unitSettings.units.length, count);
   assert.equal(D.unitSettings.draft, null);
});

test("Unidades escapa conteúdo e informa busca sem resultado", () => {
   const context = setup();
   const { api, html } = context;
   editUnit(context, {
      identificacao: '<img src="x">',
      torre: "A",
      andar: "<script>",
   });
   saveUnit(context);
   assert.match(html(), /&lt;img src=&quot;x&quot;&gt;/);
   assert.doesNotMatch(html(), /<script>|<img src="x">/);

   api.onCondoInput({
      target: {
         value: "inexistente",
         selectionStart: 11,
         closest: () => null,
         matches: (selector) => selector === "[data-unit-search]",
      },
   });

   assert.match(html(), /Nenhuma unidade encontrada/);
});

test("rever etapas protege a edição de unidade e preserva cadastros salvos", () => {
   const context = setup();
   const { D, api, click, html } = context;
   context.open();
   api.switchTab("ricardo");
   editUnit(context, { identificacao: "Salva", torre: "A" });
   saveUnit(context);
   const id = D.unitSettings.units.find((u) => u.identificacao === "Salva").id;
   editUnit(context, { identificacao: "Não salva" }, id);

   api.goStep(1);

   assert.match(html(), /role="alertdialog"/);
   click("data-condo-discard");
   assert.equal(api.ui().step, 1);
   assert.equal(D.unitSettings.draft, null);
   assert.equal(
      D.unitSettings.units.find((u) => u.id === id).identificacao,
      "Salva",
   );
});

function editResident(context, values, id = null) {
   context.click("data-condo-page", "moradores");
   context.click(id ? "data-resident-edit" : "data-resident-new", id || "");
   for (const [name, value] of Object.entries(values)) {
      context.api.onCondoInput({
         target: {
            name,
            value,
            closest: (selector) =>
               selector === "[data-resident-form]" ? {} : null,
         },
      });
   }
}

function saveResident(context) {
   context.api.onCondoSubmit({
      target: { matches: (selector) => selector === "[data-resident-form]" },
      preventDefault() {},
   });
}

test("cadastra morador com cinco campos e preserva busca, filtro e conversas", () => {
   const context = setup();
   const { D, api, html, click } = context;
   const previous = JSON.stringify(api.state());
   click("data-condo-page", "moradores");
   assert.doesNotMatch(html(), /class="back"/);
   api.onCondoInput({
      target: {
         value: "teste",
         selectionStart: 5,
         closest: () => null,
         matches: (selector) => selector === "[data-resident-search]",
      },
   });
   api.onCondoInput({
      target: {
         value: "B",
         closest: () => null,
         matches: (selector) => selector === "[data-resident-tower]",
      },
   });
   assert.match(html(), /Nenhum morador encontrado/);
   const unitId = D.residentSettings.residents[0].unidadeId;

   editResident(context, {
      nome: "Pessoa teste",
      unidadeId: unitId,
      email: "pessoa@example.test",
   });
   assert.doesNotMatch(html(), /data-resident-back|Voltar para Moradores/);
   assert.match(html(), /value="proprietario" selected/);
   assert.match(html(), /name="whatsapp"/);
   assert.match(html(), /name="email"/);
   saveResident(context);

   assert.equal(D.residentSettings.residents.length, 2);
   assert.equal(api.ui().panel.residentSearch, "teste");
   assert.equal(api.ui().panel.residentTower, "B");
   assert.match(html(), /Pessoa teste/);
   assert.match(html(), /pessoa@example.test/);
   assert.match(context.notice(), /Morador cadastrado/);
   assert.doesNotMatch(html(), /data-resident-back/);
   assert.equal(JSON.stringify(api.state()), previous);
});

test("morador inválido mantém preenchimento e foca o primeiro erro; edição preserva identidade", () => {
   const context = setup();
   const { D, html } = context;
   editResident(
      context,
      { nome: "", unidadeId: "inválida", email: "inválido" },
      "fernanda",
   );

   saveResident(context);

   assert.match(html(), /aria-invalid="true"/);
   assert.equal(context.focused(), "#panel #resident-nome");
   assert.equal(D.residentSettings.draft.email, "inválido");
   D.residentSettings.update("nome", "Moradora teste");
   D.residentSettings.update("unidadeId", D.unitSettings.units[0].id);
   D.residentSettings.update("email", "");
   D.residentSettings.update("tipo", "inquilino");
   saveResident(context);
   assert.equal(D.residentSettings.residents.length, 1);
   assert.equal(D.residentSettings.residents[0].id, "fernanda");
   assert.match(html(), /Inquilino/);
   assert.match(context.notice(), /Morador atualizado/);
});

for (const destination of [
   "solicitações",
   "perfil",
   "unidades",
   "moradores",
   "geral",
   "persona",
   "sair",
   "detalhe",
]) {
   test("protege rascunho de morador ao sair por " + destination, () => {
      const context = setup();
      const { D, api, html, click } = context;
      editResident(context, { nome: "Não salvar" });
      const leave = () => {
         if (destination === "solicitações") {
            click("data-nav", "pedidos");
         }
         if (destination === "perfil") {
            click("data-nav", "perfil");
         }
         if (["unidades", "moradores", "geral"].includes(destination)) {
            click("data-condo-page", destination);
         }
         if (destination === "persona") {
            api.switchTab("fernanda");
         }
         if (destination === "sair") {
            click("data-panel-logout");
         }
         if (destination === "detalhe") {
            click("data-case", "124");
         }
      };

      leave();

      assert.match(html(), /role="alertdialog"/);
      click("data-condo-stay");
      assert.equal(D.residentSettings.draft.nome, "Não salvar");
      assert.equal(context.focused(), "#panel #resident-nome");
      leave();
      api.onCondoKeydown({ key: "Escape", preventDefault() {} });
      assert.equal(D.residentSettings.draft.nome, "Não salvar");
      leave();
      click("data-condo-discard");
      assert.equal(D.residentSettings.draft, null);
      assert.equal(D.residentSettings.residents.length, 1);
      assert.doesNotMatch(html(), /role="alertdialog"/);
   });
}

test("cadastro vazio cancela sem diálogo; Cancelar descarta; Recomeçar restaura Fernanda", () => {
   const context = setup();
   const { D, api, click, html } = context;
   editResident(context, {});
   click("data-resident-cancel");
   assert.equal(D.residentSettings.draft, null);
   assert.doesNotMatch(html(), /role="alertdialog"/);
   editResident(context, { nome: "Descartar" });
   click("data-resident-cancel");
   assert.equal(D.residentSettings.draft, null);
   editResident(context, {
      nome: "Outro morador",
      unidadeId: D.unitSettings.units[0].id,
   });
   saveResident(context);
   click("data-nav", "perfil");
   api.switchTab("fernanda");
   api.switchTab("ricardo");
   assert.equal(D.residentSettings.residents.length, 2);

   api.restart();

   assert.equal(D.residentSettings.residents.length, 1);
   assert.equal(D.residentSettings.residents[0].nome, "Fernanda");
   assert.equal(D.residentApto(), "84B");
});

test("edição da unidade aparece em Moradores e novas solicitações usam o vínculo atual", () => {
   const context = setup();
   const { D, api, html, click } = context;
   const history = JSON.stringify(api.state());
   const resident = D.residentSettings.residents[0];
   editUnit(context, { identificacao: "Cobertura B" }, resident.unidadeId);
   saveUnit(context);
   click("data-condo-page", "moradores");
   assert.match(html(), /Cobertura B · Torre B/);
   assert.equal(JSON.stringify(api.state()), history);
   const unit = D.unitSettings.units.find((u) => u.torre === "A");
   editResident(context, { unidadeId: unit.id }, "fernanda");
   saveResident(context);

   context.open();

   const live = api.state().cases.find((c) => c.live);
   assert.equal(live.apto, unit.identificacao);
   assert.equal(live.owner, "fernanda");
   D.residentSettings.begin("fernanda");
   D.residentSettings.update("unidadeId", resident.unidadeId);
   D.residentSettings.save();
   assert.equal(live.apto, unit.identificacao);
   assert.equal(
      JSON.stringify(api.state().cases.filter((c) => !c.live)),
      JSON.stringify(JSON.parse(history).cases),
   );
});

test("rever uma etapa protege o rascunho de morador e preserva os dados salvos", () => {
   const context = setup();
   const { D, api, click, html } = context;
   context.open();
   api.switchTab("ricardo");
   editResident(context, { nome: "Fernanda teste" }, "fernanda");
   saveResident(context);
   editResident(context, { nome: "Não salva" }, "fernanda");

   api.goStep(1);

   assert.match(html(), /role="alertdialog"/);
   click("data-condo-discard");
   assert.equal(api.ui().step, 1);
   assert.equal(D.residentSettings.residents[0].nome, "Fernanda teste");
});

test("Moradores escapa dados externos e não acrescenta personas ao cadastrar", () => {
   const context = setup();
   const { D, api, html } = context;
   const chats = Object.keys(api.state().chats).join(",");
   editResident(context, {
      nome: '<img src="x">',
      unidadeId: D.unitSettings.units[0].id,
      email: "pessoa@example.test",
   });

   saveResident(context);

   assert.match(html(), /&lt;img src=&quot;x&quot;&gt;/);
   assert.doesNotMatch(html(), /<img src="x">/);
   assert.equal(Object.keys(api.state().chats).join(","), chats);
});

function editStaff(context, values, id = "joao") {
   context.click("data-condo-page", "equipe");
   context.click("data-staff-edit", id);
   for (const [name, value] of Object.entries(values)) {
      context.api.onCondoInput({
         target: {
            name,
            value,
            closest: (selector) =>
               selector === "[data-staff-form]" ? {} : null,
         },
      });
   }
}
function saveStaff(context) {
   context.api.onCondoSubmit({
      target: { matches: (selector) => selector === "[data-staff-form]" },
      preventDefault() {},
   });
}

test("Equipe lista dois profissionais e edita sem botão de voltar nem campos de acesso", () => {
   const context = setup();
   const { D, api, click, html, notice, storageReads } = context;
   click("data-condo-page", "equipe");
   assert.equal((html().match(/data-staff-edit=/g) || []).length, 2);
   assert.match(html(), /João/);
   assert.match(html(), /Marcos/);
   const state = JSON.stringify(api.state());
   const operational = JSON.stringify({ staff: D.STAFF, route: D.ROUTE });
   editStaff(context, {
      nome: "João atualizado",
      whatsapp: "(11) 99999-1234",
      email: "joao@example.test",
   });
   assert.doesNotMatch(
      html(),
      /Voltar para|data-staff-back|name="cargo"|name="area"|password|Permissões/,
   );
   assert.match(html(), /<dd>Zelador/);

   saveStaff(context);

   assert.equal(D.staffSettings.professionals[0].nome, "João atualizado");
   assert.match(html(), /João atualizado/);
   assert.match(notice(), /Profissional atualizado/);
   assert.equal(JSON.stringify(api.state()), state);
   assert.equal(
      JSON.stringify({ staff: D.STAFF, route: D.ROUTE }),
      operational,
   );
   assert.deepEqual(storageReads, ["domio-guia"]);
});

test("Equipe mantém o rascunho inválido e Cancelar preserva os dados salvos", () => {
   const context = setup();
   const { D, click, html, focused } = context;
   const initial = JSON.stringify(D.staffSettings.professionals);
   editStaff(context, { nome: "", email: "inválido" });

   saveStaff(context);

   assert.match(html(), /aria-invalid="true"/);
   assert.equal(focused(), "#panel #staff-nome");
   assert.equal(D.staffSettings.draft.email, "inválido");
   click("data-staff-cancel");
   assert.equal(D.staffSettings.draft, null);
   assert.equal(JSON.stringify(D.staffSettings.professionals), initial);
   assert.equal((html().match(/data-staff-edit=/g) || []).length, 2);
});

for (const destination of ["sidebar", "persona", "sair", "etapa"]) {
   test("Equipe protege o rascunho ao sair por " + destination, () => {
      const context = setup();
      const { D, api, open, click, html } = context;
      if (destination === "etapa") {
         open();
         api.switchTab("ricardo");
      }
      editStaff(context, { nome: "Não salvar" });
      const leave = () => {
         if (destination === "sidebar") {
            click("data-condo-page", "moradores");
         } else if (destination === "persona") {
            api.switchTab("fernanda");
         } else if (destination === "sair") {
            click("data-panel-logout");
         } else {
            api.goStep(1);
         }
      };

      leave();

      assert.match(html(), /role="alertdialog"/);
      click("data-condo-stay");
      assert.equal(D.staffSettings.draft.nome, "Não salvar");
      leave();
      click("data-condo-discard");
      assert.equal(D.staffSettings.draft, null);
      assert.equal(D.staffSettings.professionals[0].nome, "João");
   });
}

test("Equipe salva em memória, mantém dados ao rever etapa e restaura ao Recomeçar", () => {
   const context = setup();
   const { D, api, open } = context;
   open();
   api.switchTab("ricardo");
   editStaff(context, { nome: "João atualizado" });
   saveStaff(context);

   api.goStep(1);

   assert.equal(D.staffSettings.professionals[0].nome, "João atualizado");
   api.restart();
   assert.equal(D.staffSettings.professionals[0].nome, "João");
});

function newStaff(context, values) {
   context.click("data-condo-page", "equipe");
   context.click("data-staff-new");
   for (const [name, value] of Object.entries(values)) {
      context.api.onCondoInput({
         target: {
            name,
            value,
            closest: (selector) =>
               selector === "[data-staff-form]" ? {} : null,
         },
      });
   }
}

test("cadastra profissional administrativo sem criar persona ou responsável interativo", () => {
   const context = setup();
   const { D, api, click, html, notice, storageReads } = context;
   const state = JSON.stringify(api.state());
   const operational = JSON.stringify({ staff: D.STAFF, route: D.ROUTE });
   newStaff(context, {
      nome: "Carla",
      cargo: "Limpeza",
      email: "carla@example.test",
   });
   assert.match(html(), /Novo profissional/);
   assert.match(context.guide(), /Cadastrar profissional/);
   assert.match(html(), /name="cargo"/);
   assert.doesNotMatch(html(), /Voltar para|password/);

   saveStaff(context);

   const person = D.staffSettings.professionals.at(-1);
   assert.equal(D.staffSettings.professionals.length, 3);
   assert.match(html(), /Carla/);
   assert.doesNotMatch(
      html(),
      /Cadastro administrativo|apenas no cadastro da equipe/,
   );
   assert.match(notice(), /Profissional cadastrado/);
   assert.equal(JSON.stringify(api.state()), state);
   assert.equal(
      JSON.stringify({ staff: D.STAFF, route: D.ROUTE }),
      operational,
   );
   click("data-case", "127");
   assert.doesNotMatch(html(), new RegExp('data-resp="' + person.id + '"'));
   assert.deepEqual(storageReads, ["domio-guia"]);
   click("data-condo-page", "equipe");
   click("data-staff-edit", person.id);
   assert.match(html(), /name="cargo"/);
   api.onCondoInput({
      target: {
         name: "cargo",
         value: "Supervisora",
         closest: (selector) => (selector === "[data-staff-form]" ? {} : null),
      },
   });
   saveStaff(context);
   assert.equal(D.staffSettings.professionals.length, 3);
   assert.equal(D.staffSettings.professionals.at(-1).cargo, "Supervisora");
});

test("novo profissional inválido mantém preenchimento e Cancelar não cria registro", () => {
   const context = setup();
   const { D, click, html, focused } = context;
   newStaff(context, { nome: "Carla", cargo: "" });

   saveStaff(context);

   assert.match(html(), /aria-invalid="true"/);
   assert.equal(focused(), "#panel #staff-cargo");
   assert.equal(D.staffSettings.draft.nome, "Carla");
   click("data-staff-cancel");
   assert.equal(D.staffSettings.professionals.length, 2);
   assert.equal(D.staffSettings.draft, null);
   assert.match(html(), /data-staff-new/);
});

for (const action of ["sidebar", "persona", "sair"]) {
   test("protege novo cadastro administrativo ao sair por " + action, () => {
      const context = setup();
      const { D, api, click, html } = context;
      newStaff(context, { nome: "Carla", cargo: "Limpeza" });
      const leave = () => {
         if (action === "sidebar") {
            click("data-condo-page", "geral");
         } else if (action === "persona") {
            api.switchTab("fernanda");
         } else {
            click("data-panel-logout");
         }
      };

      leave();

      assert.match(html(), /role="alertdialog"/);
      click("data-condo-stay");
      assert.equal(D.staffSettings.draft.nome, "Carla");
      leave();
      click("data-condo-discard");
      assert.equal(D.staffSettings.professionals.length, 2);
      assert.equal(D.staffSettings.draft, null);
   });
}

test("novo cadastro salvo fica em memória ao navegar e é removido ao Recomeçar", () => {
   const context = setup();
   const { D, api, click, open } = context;
   open();
   api.switchTab("ricardo");
   newStaff(context, { nome: "Carla", cargo: "Limpeza" });
   saveStaff(context);
   click("data-panel-logout");
   click("data-panel-login");

   api.goStep(1);

   assert.equal(D.staffSettings.professionals.length, 3);
   api.restart();
   assert.equal(D.staffSettings.professionals.length, 2);
});

function inputLogin(context, email, password) {
   for (const [name, value] of Object.entries({ email, password })) {
      context.api.onCondoInput({
         target: {
            name,
            value,
            closest: (selector) =>
               selector === "[data-login-form]" ? {} : null,
         },
      });
   }
}
function submitLogin(context) {
   context.api.onCondoSubmit({
      target: { matches: (selector) => selector === "[data-login-form]" },
      preventDefault() {},
   });
}

test("painel abre liberado e Sair exibe loading antes de mostrar o login", () => {
   const context = setup();
   const { api, click, html, advance } = context;
   assert.doesNotMatch(html(), /data-login-form/);
   const state = JSON.stringify(api.state());

   click("data-panel-logout", "", false);

   assert.match(html(), /Saindo do painel/);
   assert.doesNotMatch(html(), /data-login-form|data-nav=/);
   click("data-panel-login", "", false);
   submitLogin(context);
   assert.equal(api.login().phase, "loading");
   advance(699);
   assert.doesNotMatch(html(), /data-login-form/);
   advance(1);
   assert.match(html(), /data-login-form/);
   assert.match(html(), /Dômio · Painel de gestão/);
   assert.doesNotMatch(html(), /Lembrar meu acesso|Painel do síndico/);
   assert.equal(JSON.stringify(api.state()), state);
});

test("formulário aceita valores livres e preserva dados, filtros e relógio ao reentrar", () => {
   const context = setup();
   const { D, api, click, html, storageReads } = context;
   editCondo(context, { nome: "Condomínio Ipê" });
   saveCondo(context);
   click("data-nav", "pedidos");
   click("data-filter", "atrasados");
   const state = JSON.stringify(api.state());
   click("data-panel-logout");
   inputLogin(context, "qualquer texto", "qualquer senha");

   submitLogin(context);

   assert.match(html(), /<h2>Solicitações<\/h2>/);
   assert.equal(D.CONDO.nome, "Condomínio Ipê");
   assert.equal(api.ui().panel.filter, "atrasados");
   assert.equal(JSON.stringify(api.state()), state);
   assert.deepEqual(storageReads, ["domio-guia"]);
});

test("recomeçar durante loading cancela o timer e mantém o fluxo inicial liberado", () => {
   const { api, click, html, advance } = setup();
   click("data-panel-logout", "", false);

   api.restart();
   advance(2000);
   api.switchTab("ricardo");

   assert.match(html(), /<h2>Solicitações<\/h2>/);
   assert.doesNotMatch(html(), /data-login-form|Saindo do painel/);
   assert.equal(api.login().phase, "idle");
});

test("ajuda e mostrar senha funcionam sem liberar o painel", () => {
   const context = setup();
   const { click, html } = context;
   click("data-panel-logout");
   inputLogin(context, "gestao@domio.test", "SenhaTeste");
   click("data-login-toggle");
   assert.match(html(), /name="password" type="text"/);

   click("data-login-help");

   assert.match(html(), /Recuperar acesso/);
   assert.doesNotMatch(html(), /data-nav=|SenhaTeste/);
   click("data-login-back");
   assert.match(html(), /name="password" type="password" value=""/);
});

test("campos preenchidos não abrem o painel antes de Entrar novamente", () => {
   const context = setup();
   const { api, click, html } = context;
   click("data-panel-logout");
   const state = JSON.stringify(api.state());

   assert.match(html(), /name="email" type="email" value="gestao@domio.test"/);
   assert.match(html(), /name="password" type="password" value="Domio123!"/);
   assert.equal(api.login().phase, "login");
   assert.doesNotMatch(html(), /Para testar|Preencher acesso|data-login-demo/);
   assert.doesNotMatch(html(), /data-nav=/);
   submitLogin(context);
   assert.match(html(), /<h2>Solicitações<\/h2>/);
   assert.equal(JSON.stringify(api.state()), state);
});

test("campos apagados também permitem entrar novamente", () => {
   const context = setup();
   context.click("data-panel-logout");
   inputLogin(context, "", "");

   submitLogin(context);

   assert.match(context.html(), /<h2>Solicitações<\/h2>/);
   assert.equal(context.api.login().phase, "idle");
});
