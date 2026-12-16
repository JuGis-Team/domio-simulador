const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function setup() {
   const context = vm.createContext({ window: {} });
   for (const file of ["engine.js", "condo-settings.js", "data.js"]) {
      vm.runInContext(
         fs.readFileSync(path.join(__dirname, "../js", file), "utf8"),
         context,
      );
   }
   const D = context.window.Domio;
   return { D, settings: D.condoSettings };
}

test("rascunho não modifica os dados salvos e cancelamento os preserva", () => {
   const { D, settings } = setup();
   const before = JSON.stringify(D.CONDO);

   settings.begin();
   settings.update("nome", "Condomínio das Flores");

   assert.equal(settings.dirty(), true);
   assert.equal(JSON.stringify(D.CONDO), before);
   settings.cancel();
   assert.equal(settings.draft, null);
   assert.equal(JSON.stringify(D.CONDO), before);
});

test("salva valores normalizados, preserva acentos, capitalização e estrutura", () => {
   const { D, settings } = setup();
   settings.begin();
   for (const [key, value] of Object.entries({
      nome: "  Condomínio ipê  ",
      cidade: "  São José dos Campos ",
      uf: "SP",
      cep: "12200-000",
      numero: "s/n",
   })) {
      settings.update(key, value);
   }
   settings.update("torres", "99");
   settings.update("unidades", "1");
   settings.update("__proto__", "indevido");

   const saved = settings.save();

   assert.equal(saved, true);
   assert.equal(D.CONDO.nome, "Condomínio ipê");
   assert.equal(D.CONDO.cidade, "São José dos Campos");
   assert.equal(D.CONDO.cep, "12200000");
   assert.equal(settings.formatCep(D.CONDO.cep), "12200-000");
   assert.equal(D.CONDO.numero, "s/n");
   assert.equal(D.CONDO.torres, 2);
   assert.equal(D.CONDO.unidades, 216);
   assert.equal(settings.draft, null);
   assert.equal(settings.dirty(), false);
   assert.equal(settings.save(), false);
});

for (const [field, value] of [
   ["nome", "   "],
   ["nome", "ab"],
   ["nome", "a".repeat(101)],
   ["cidade", ""],
   ["cidade", "A"],
   ["cidade", "a".repeat(101)],
   ["uf", ""],
   ["uf", "XX"],
   ["uf", "constructor"],
   ["cep", "12345"],
   ["cep", "12345-abc"],
   ["cep", "123456789"],
   ["logradouro", "a".repeat(151)],
   ["numero", "a".repeat(21)],
   ["bairro", "a".repeat(101)],
]) {
   test(
      "rejeita valor inválido em " + field + ": " + value.slice(0, 12),
      () => {
         const { D, settings } = setup();
         const before = JSON.stringify(D.CONDO);
         settings.begin();
         settings.update(field, value);

         const saved = settings.save();

         assert.equal(saved, false);
         assert.ok(settings.errors[field]);
         assert.equal(settings.draft[field], value);
         assert.equal(JSON.stringify(D.CONDO), before);
      },
   );
}

test("permite endereço vazio e limites exatos sem aceitar valores de outro tipo", () => {
   const { D, settings } = setup();
   settings.begin();
   settings.update("nome", "a".repeat(100));
   settings.update("logradouro", "a".repeat(150));
   settings.update("numero", "10A");
   settings.update("bairro", "a".repeat(100));
   settings.update("cep", "   ");
   settings.update("cidade", null);

   assert.equal(settings.save(), true);
   assert.equal(D.CONDO.cep, "");
   assert.equal(D.CONDO.cidade, "São Paulo");
   assert.equal(D.CONDO.numero, "10A");
   settings.begin();
   assert.equal(settings.dirty(), false);
   settings.update("nome", " " + D.CONDO.nome + " ");
   assert.equal(settings.dirty(), false);
});

test("novas mensagens usam o nome salvo e mensagens anteriores são preservadas", () => {
   const { D, settings } = setup();
   const state = D.initialState();
   D.reduce(state, { type: "user_text", who: "fernanda", text: "Oi" });
   const old = state.chats.fernanda.at(-1);
   const original = old.text;
   settings.begin();
   settings.update("nome", "Condomínio das Flores");
   settings.save();

   assert.equal(old.text, original);
   // Um novo atendimento usa a configuração atual sem reescrever o histórico.
   const fresh = D.initialState();
   D.reduce(fresh, { type: "user_text", who: "fernanda", text: "Oi" });
   assert.match(fresh.chats.fernanda.at(-1).text, /Condomínio das Flores/);
});

test("recomeçar e abrir novamente restauram os dados iniciais", () => {
   const { D, settings } = setup();
   settings.begin();
   settings.update("nome", "Condomínio das Flores");
   settings.save();

   settings.reset();

   assert.equal(D.CONDO.nome, "Residencial Parque das Acácias");
   assert.equal(D.CONDO.uf, "SP");
   assert.equal(settings.draft, null);
   assert.equal(setup().D.CONDO.nome, D.CONDO.nome);
});
