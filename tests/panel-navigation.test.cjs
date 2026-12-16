const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function setup() {
   let sequence = 0;
   const timers = new Map();
   const elements = new Map();
   const storageReads = [];
   let focused = null;
   const document = {
      querySelectorAll: () => [],
      addEventListener() {},
      querySelector(selector) {
         if (!elements.has(selector)) {
            elements.set(selector, {
               innerHTML: "",
               textContent: "",
               dataset: {},
               scrollTop: 0,
               focus() {
                  focused = selector;
               },
               classList: { toggle() {} },
               querySelector: (child) =>
                  document.querySelector(selector + " " + child),
            });
         }
         return elements.get(selector);
      },
   };
   const context = vm.createContext({
      window: {},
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
      performance: { now: () => 0 },
      setTimeout(callback) {
         const id = ++sequence;
         timers.set(id, callback);
         return id;
      },
      clearTimeout: (id) => timers.delete(id),
   });
   for (const file of ["engine.js", "data.js", "panel-navigation.js"]) {
      vm.runInContext(
         fs.readFileSync(path.join(__dirname, "../js", file), "utf8"),
         context,
      );
   }
   const source = fs.readFileSync(path.join(__dirname, "../js/ui.js"), "utf8");
   vm.runInContext(
      source.replace(
         'document.addEventListener("DOMContentLoaded", init);',
         "window.testUi = { boot, restart, dispatch, switchTab, goStep, navigatePanel, onPanelClick, dismissPanelAccount, renderPanel, handoff, toast, state: () => S, ui: () => ui }; render = () => { renderPanel(); renderExplain(); }; renderHandoff = () => {};",
      ),
      context,
   );
   const D = context.window.Domio;
   const api = context.window.testUi;
   api.boot();
   api.switchTab("ricardo");
   const click = (attribute, value = "") => {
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
   return {
      D,
      api,
      click,
      choose,
      open,
      storageReads,
      html: () => document.querySelector("#panel").innerHTML,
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

test("Perfil mostra somente os dados e a saída, com retorno à lista filtrada", () => {
   const { api, click, html, guide } = setup();
   click("data-filter", "concluidos");
   const state = JSON.stringify(api.state());

   click("data-nav", "perfil");

   assert.match(html(), /<h3>Dados do perfil<\/h3>/);
   assert.match(html(), /Perfil de acesso/);
   assert.match(html(), /data-panel-logout>Sair/);
   assert.match(html(), /data-nav="perfil" aria-current="page"/);
   assert.doesNotMatch(html(), /Alterar senha|Segurança|type="password"|<form/);
   assert.match(guide(), /Consulte os dados do perfil/);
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

   assert.match(html(), /<dd>Fernanda<\/dd>/);
   assert.match(html(), /84B · Torre B/);
   assert.equal((html().match(/<dt>Moradora<\/dt>/g) || []).length, 1);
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
   assert.match(html(), /<h3>Dados do perfil<\/h3>/);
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
