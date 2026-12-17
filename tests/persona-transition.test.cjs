const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function setup(mobile = false) {
   let now = 0;
   let sequence = 0;
   const timers = new Map();
   const elements = new Map();
   const document = {
      hidden: false,
      addEventListener() {},
      querySelectorAll: () => [],
      querySelector(selector) {
         if (!elements.has(selector))
            elements.set(selector, {
               innerHTML: "",
               textContent: "",
               dataset: {},
               classList: { toggle() {} },
               setAttribute() {},
               removeAttribute() {},
               focus() {},
            });
         return elements.get(selector);
      },
   };
   const context = vm.createContext({
      window: { matchMedia: () => ({ matches: mobile }) },
      document,
      localStorage: { getItem: () => null },
      performance: { now: () => now },
      setTimeout(callback, delay) {
         const id = ++sequence;
         timers.set(id, { at: now + delay, callback });
         return id;
      },
      clearTimeout: (id) => timers.delete(id),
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
      "panel-navigation.js",
      "panel-requests.js",
   ]) {
      vm.runInContext(
         fs.readFileSync(path.join(__dirname, "../js", file), "utf8"),
         context,
      );
   }
   const uiSource = fs.readFileSync(
      path.join(__dirname, "../js/ui.js"),
      "utf8",
   );
   // Executa o fluxo real da interface, substituindo apenas os desenhos das telas
   // e os temporizadores. O guia usa sua renderização original.
   vm.runInContext(
      uiSource.replace(
         'document.addEventListener("DOMContentLoaded", init);',
         "window.testUi = { boot, dispatch, pauseTransition, finishTransition, switchTab, goStep, restart, onVisibilityChange, state: () => S, ui: () => ui }; render = () => { renderExplain(); renderTransitionNotice(); }; renderPanel = () => {}; renderHandoff = () => {};",
      ),
      context,
   );
   const D = context.window.Domio;
   const api = context.window.testUi;
   api.boot();
   const advance = (duration) => {
      const target = now + duration;
      while (true) {
         const next = [...timers]
            .filter(([, timer]) => timer.at <= target)
            .sort((a, b) => a[1].at - b[1].at)[0];
         if (!next) {
            break;
         }
         now = next[1].at;
         timers.delete(next[0]);
         next[1].callback();
      }
      now = target;
   };
   const choose = (who, value) => {
      const m = api
         .state()
         .chats[who].findLast((m) => D.canChoose(api.state(), who, m, value));
      assert.ok(m, "Opção disponível: " + value);
      const option = (m.buttons || m.list.rows).find((b) => b.id === value);
      api.dispatch({
         type: "user_choice",
         who,
         msgId: m.id,
         value,
         label: option.label,
      });
   };
   const text = (value) =>
      api.dispatch({ type: "user_text", who: "fernanda", text: value });
   const open = () => {
      text("Oi");
      choose("fernanda", "nova");
      text("A tomada do jardim está quebrada");
      choose("fernanda", "fnomedia");
      choose("fernanda", "fopen");
   };
   return {
      D,
      api,
      document,
      advance,
      choose,
      text,
      open,
      guide: () => document.querySelector("#explain").innerHTML,
      notice: () => document.querySelector("#persona-transition"),
      seconds: () =>
         document.querySelector("#persona-transition [data-transition-seconds]")
            .textContent,
   };
}

test("no celular aguarda oito segundos e mostra as ações do modal", () => {
   const { api, open, advance, notice } = setup(true);
   open();

   assert.match(notice().innerHTML, /data-transition-progress/);
   assert.match(notice().innerHTML, /Ir agora.*Ler com calma/);
   advance(7999);
   assert.equal(api.ui().tab, "fernanda");
   advance(1);

   assert.equal(api.ui().tab, "joao");
});

test("no celular a pausa mantém a confirmação até a pessoa continuar", () => {
   const { api, open, advance, notice } = setup(true);
   open();

   advance(2000);
   api.pauseTransition();
   advance(10000);

   assert.equal(api.ui().tab, "fernanda");
   assert.match(notice().innerHTML, /Pausado/);
   api.finishTransition();
   assert.equal(api.ui().tab, "joao");
});

test("mantém a confirmação por oito segundos sem avançar o relógio simulado", () => {
   const { api, open, advance, guide, notice } = setup();
   open();
   const clock = api.state().clock;

   advance(7999);
   assert.equal(api.ui().tab, "fernanda");
   assert.equal(api.ui().step, 2);
   assert.match(guide(), /A seguir: Zelador/);
   assert.match(notice().innerHTML, /Ir agora.*Ler com calma/);
   assert.match(guide(), /id="persona-transition"/);
   assert.doesNotMatch(guide(), /Toque em.*Amanhã/);
   advance(1);

   assert.equal(api.ui().tab, "joao");
   assert.equal(api.ui().transition, null);
   assert.equal(api.state().clock, clock);
});

test("Ir agora troca imediatamente e cancela o temporizador anterior", () => {
   const { api, open, advance } = setup();
   open();

   api.finishTransition();
   api.switchTab("ricardo");
   advance(10000);

   assert.equal(api.ui().tab, "ricardo");
   assert.equal(api.ui().transition, null);
});

test("Ler com calma mantém a tela até a pessoa continuar", () => {
   const { api, document, open, advance, guide, notice } = setup();
   open();

   api.pauseTransition();
   document.hidden = true;
   api.onVisibilityChange();
   advance(20000);
   document.hidden = false;
   api.onVisibilityChange();
   advance(20000);

   assert.equal(api.ui().tab, "fernanda");
   assert.match(notice().innerHTML, /Continue quando terminar de ler/);
   assert.match(notice().innerHTML, /Pausado/);
   assert.match(notice().innerHTML, /Ir agora/);
   assert.doesNotMatch(notice().innerHTML, /Ler com calma/);
   api.finishTransition();
   assert.equal(api.ui().tab, "joao");
});

for (const tab of ["fernanda", "ricardo"]) {
   test("navegação manual cancela a troca para a aba " + tab, () => {
      const { api, open, advance } = setup();
      open();

      api.switchTab(tab);
      advance(10000);

      assert.equal(api.ui().tab, tab);
      assert.equal(api.ui().transition, null);
   });
}

for (const step of [1, 2]) {
   test(
      "seleção manual da etapa " + step + " é imediata e cancela a troca",
      () => {
         const { api, open, advance } = setup();
         open();

         api.goStep(step);
         advance(10000);

         assert.equal(api.ui().step, step);
         assert.equal(api.ui().tab, step === 1 ? "fernanda" : "joao");
         assert.equal(api.ui().transition, null);
      },
   );
}

test("recomeçar cancela a troca antiga sem antecipar uma nova sessão", () => {
   const { api, open, advance } = setup();
   open();
   advance(1000);

   api.restart();
   assert.equal(api.ui().transition, null);
   assert.equal(api.ui().step, 1);
   open();
   advance(7000);

   assert.equal(api.ui().tab, "fernanda");
   advance(1000);
   assert.equal(api.ui().tab, "joao");
});

test("nova ação válida cancela a troca, mas ação inválida não interrompe a leitura", () => {
   const { api, open, advance, text } = setup();
   open();
   const pending = api.ui().transition;

   api.dispatch({
      type: "user_choice",
      who: "fernanda",
      msgId: "inexistente",
      value: "fopen",
   });
   text(" ");
   assert.equal(api.ui().transition, pending);
   text("Oi");
   advance(10000);

   assert.equal(api.ui().transition, null);
   assert.equal(api.ui().tab, "fernanda");
});

test("contagem considera apenas o tempo com a página visível", () => {
   const { api, document, open, advance } = setup();
   open();
   advance(1500);

   document.hidden = true;
   api.onVisibilityChange();
   advance(20000);
   assert.equal(api.ui().tab, "fernanda");
   document.hidden = false;
   api.onVisibilityChange();
   advance(6499);
   assert.equal(api.ui().tab, "fernanda");
   advance(1);

   assert.equal(api.ui().tab, "joao");
});

test("não começa a contagem quando a ação ocorre em segundo plano", () => {
   const { api, document, open, advance } = setup();
   document.hidden = true;
   open();

   advance(20000);
   assert.equal(api.ui().tab, "fernanda");
   document.hidden = false;
   api.onVisibilityChange();
   advance(7999);
   assert.equal(api.ui().tab, "fernanda");
   advance(1);

   assert.equal(api.ui().tab, "joao");
});

test("preserva confirmações do zelador e da moradora e avança o dia imediatamente", () => {
   const { api, open, choose, advance } = setup();
   open();
   api.finishTransition();

   choose("joao", "prazo:128:1");
   assert.equal(api.ui().tab, "joao");
   assert.equal(api.ui().transition.actor, "fernanda");
   api.finishTransition();
   api.dispatch({ type: "next_day", num: 128 });
   assert.equal(api.ui().tab, "joao");
   assert.equal(api.ui().step, 4);
   assert.equal(api.ui().transition, null);
   choose("joao", "task:128");
   choose("joao", "concl:128");
   choose("joao", "snophoto:128");
   assert.equal(api.ui().tab, "joao");
   advance(8000);
   assert.equal(api.ui().tab, "fernanda");
   choose("fernanda", "sim:128");
   assert.equal(api.ui().tab, "fernanda");
   advance(8000);

   assert.equal(api.ui().tab, "ricardo");
   assert.equal(api.ui().panel.view, "case");
   assert.equal(api.ui().panel.num, 128);
});

test("contador do guia mostra os oito segundos até a troca", () => {
   const { api, open, advance, notice, seconds } = setup();
   open();
   assert.equal(notice().hidden, false);
   assert.match(notice().innerHTML, /<span data-transition-seconds>8<\/span>s/);

   for (const expected of ["7", "6", "5", "4", "3", "2", "1"]) {
      advance(1000);
      assert.equal(seconds(), expected);
      assert.equal(api.ui().tab, "fernanda");
   }
   advance(1000);

   assert.equal(api.ui().tab, "joao");
   assert.equal(notice().hidden, true);
   assert.equal(notice().innerHTML, "");
});

test("contador do guia desaparece ao navegar e recomeçar", () => {
   const { api, open, notice, advance } = setup();
   open();

   api.switchTab("ricardo");
   assert.equal(notice().hidden, true);
   api.restart();
   open();
   api.restart();
   advance(10000);

   assert.equal(notice().hidden, true);
   assert.equal(api.ui().tab, "fernanda");
});
