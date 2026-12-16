const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function setup() {
   const context = vm.createContext({ window: { Domio: {} } });
   vm.runInContext(
      fs.readFileSync(path.join(__dirname, "../js/panel-fields.js"), "utf8"),
      context,
   );
   const esc = (value) =>
      String(value).replace(
         /[&<>"']/g,
         (c) =>
            ({
               "&": "&amp;",
               "<": "&lt;",
               ">": "&gt;",
               '"': "&quot;",
               "'": "&#39;",
            })[c],
      );
   return context.window.Domio.createPanelFields({ esc });
}

test("select obrigatório mantém nome, rótulo, seleção e associação do erro", () => {
   const { field } = setup();

   const html = field({
      id: "condo-uf",
      name: "uf",
      label: "UF",
      value: "SP",
      required: true,
      error: "Selecione uma UF válida.",
      options: [
         ["SP", "São Paulo"],
         ["RJ", "Rio de Janeiro"],
      ],
   });

   assert.match(html, /label for="condo-uf"/);
   assert.match(
      html,
      /<select id="condo-uf" name="uf" required aria-invalid="true" aria-describedby="condo-error-uf"/,
   );
   assert.match(html, /option value="SP" selected>São Paulo/);
   assert.match(html, /id="condo-error-uf">Selecione uma UF válida/);
   assert.match(html, /aria-hidden="true"/);
});

test("filtro compartilha o select sem exibir indicação de campo opcional", () => {
   const { field } = setup();

   const html = field({
      id: "unit-tower",
      label: "Torre",
      options: [["A", "Torre A"]],
      placeholder: "Todas as torres",
      dataAttribute: "data-unit-tower",
      optional: false,
   });

   assert.match(html, /select id="unit-tower" data-unit-tower/);
   assert.match(html, /option value="">Todas as torres/);
   assert.doesNotMatch(html, /opcional|aria-invalid|selected/);
});

test("campo de texto mantém tipo, limite e atributos usados no CEP", () => {
   const { field } = setup();

   const html = field({
      id: "condo-cep",
      name: "cep",
      label: "CEP",
      value: "12345-678",
      max: 9,
      inputmode: "numeric",
      autocomplete: "postal-code",
   });

   assert.match(html, /type="text"/);
   assert.match(
      html,
      /maxlength="9" inputmode="numeric" autocomplete="postal-code"/,
   );
   assert.match(html, /value="12345-678"/);
   assert.match(html, /opcional/);
});

test("rótulos, valores e opções com marcação são escapados", () => {
   const { field } = setup();

   const html = field({
      id: "resident-unidadeId",
      label: "<Unidade>",
      value: 'A"',
      options: [['A"', "<img src=x>"]],
   });
   const input = field({
      id: "resident-nome",
      name: "nome",
      label: "Nome",
      value: '"><script>alert(1)</script>',
      type: "email",
   });

   assert.match(html, /&lt;Unidade&gt;/);
   assert.match(html, /value="A&quot;" selected/);
   assert.match(html, /&lt;img src=x&gt;/);
   assert.doesNotMatch(html + input, /<img|<script/);
   assert.match(input, /type="email"/);
});
