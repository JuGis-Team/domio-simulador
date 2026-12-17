const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function setup() {
   const context = vm.createContext({ window: {} });
   for (const file of [
      "engine.js",
      "condo-settings.js",
      "data.js",
      "panel-requests.js",
   ]) {
      vm.runInContext(
         fs.readFileSync(path.join(__dirname, "../js", file), "utf8"),
         context,
      );
   }
   const D = context.window.Domio;
   const esc = (value) =>
      String(value)
         .replaceAll("&", "&amp;")
         .replaceAll("<", "&lt;")
         .replaceAll(">", "&gt;")
         .replaceAll('"', "&quot;");
   const requests = D.createPanelRequests({
      esc,
      cap: (value) => value[0].toUpperCase() + value.slice(1),
      liveCase: (state) => state.cases.find((item) => item.live),
   });
   const state = D.initialState();
   const ui = {
      tab: "fernanda",
      panel: { filter: "todos", num: state.cases[0].num, resp: "joao" },
      freshCases: new Set(state.cases.map((item) => item.num)),
      freshTl: { [state.cases[0].num]: 0 },
   };

   return { D, requests, state, ui };
}

test("aceita somente os filtros disponíveis nas solicitações", () => {
   const { requests } = setup();

   for (const filter of [
      "abertos",
      "andamento",
      "atrasados",
      "concluidos",
      "todos",
   ]) {
      assert.equal(requests.hasFilter(filter), true);
   }
   for (const filter of ["inexistente", "toString", "__proto__", ""]) {
      assert.equal(requests.hasFilter(filter), false);
   }
});

test("a lista usa o estado recebido a cada renderização e trata o filtro vazio", () => {
   const { requests, state, ui } = setup();
   const initialHtml = requests.list(state, ui);

   const emptyHtml = requests.list({ ...state, cases: [] }, ui);
   const restoredHtml = requests.list(state, ui);

   assert.match(initialHtml, /data-case="\d+"/);
   assert.match(emptyHtml, /Nenhuma solicitação neste filtro/);
   assert.doesNotMatch(emptyHtml, /data-case=/);
   assert.equal(restoredHtml, initialHtml);
});

test("o filtro de atrasadas acompanha o relógio recebido sem guardar o estado anterior", () => {
   const { requests, state, ui } = setup();
   const target = state.cases.find((item) => item.resp);
   state.cases = [target];
   target.status = "andamento";
   target.prazo = state.clock + 60_000;
   ui.panel.filter = "atrasados";

   const beforeDeadline = requests.list(state, ui);
   const afterDeadline = requests.list(
      { ...state, clock: target.prazo + 1 },
      ui,
   );

   assert.doesNotMatch(beforeDeadline, /data-case=/);
   assert.match(afterDeadline, new RegExp('data-case="' + target.num + '"'));
});

test("os destaques da lista são consumidos apenas quando o síndico a visualiza", () => {
   const { requests, state, ui } = setup();
   const originalCount = ui.freshCases.size;

   requests.list(state, ui);

   assert.equal(ui.freshCases.size, originalCount);

   ui.tab = "ricardo";
   const html = requests.list(state, ui);

   assert.match(html, /class="row fresh/);
   assert.equal(ui.freshCases.size, 0);
});

test("o detalhe preserva o escape dos textos e os destaques até a leitura pelo síndico", () => {
   const { requests, state, ui } = setup();
   const target = state.cases[0];
   target.desc = '<script>alert("teste")</script>';
   target.timeline[0].label = "<evento>";

   const html = requests.detail(state, ui);

   assert.match(html, /&lt;script&gt;/);
   assert.match(html, /&lt;evento&gt;/);
   assert.doesNotMatch(html, /<script>/);
   assert.equal(ui.freshTl[target.num], 0);

   ui.tab = "ricardo";
   requests.detail(state, ui);

   assert.equal(Object.hasOwn(ui.freshTl, target.num), false);
});
