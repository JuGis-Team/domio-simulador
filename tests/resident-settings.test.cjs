const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function setup() {
   const context = vm.createContext({ window: {} });
   for (const file of [
      "engine.js",
      "data.js",
      "unit-settings.js",
      "resident-settings.js",
   ]) {
      vm.runInContext(
         fs.readFileSync(path.join(__dirname, "../js", file), "utf8"),
         context,
      );
   }
   const D = context.window.Domio;
   return { D, settings: D.residentSettings };
}

function fill(context, values = {}, id = null) {
   context.settings.begin(id);
   const defaults = {
      nome: "Morador fictício",
      unidadeId: context.D.unitSettings.units[0].id,
   };
   for (const [key, value] of Object.entries({ ...defaults, ...values })) {
      context.settings.update(key, value);
   }
}

test("inicia somente com Fernanda, Proprietária e sem contatos inventados", () => {
   const { D, settings } = setup();

   const residents = settings.residents;

   assert.equal(residents.length, 1);
   assert.equal(residents[0].id, "fernanda");
   assert.equal(residents[0].nome, "Fernanda");
   assert.equal(residents[0].tipo, "proprietario");
   assert.equal(residents[0].whatsapp, "");
   assert.equal(residents[0].email, "");
   assert.equal(settings.unitFor("fernanda").identificacao, "84B");
   assert.equal(D.residentApto(), "84B");
   assert.equal(settings.unitFor("inexistente"), null);
});

test("permite nomes repetidos e vários moradores na mesma unidade, com contatos opcionais", () => {
   const context = setup();
   const { settings } = context;
   const unitId = settings.residents[0].unidadeId;
   fill(context, { nome: " Fernanda ", unidadeId: unitId });
   assert.equal(settings.draft.tipo, "proprietario");

   assert.equal(settings.save(), true);

   assert.equal(settings.residents.length, 2);
   assert.equal(settings.residents[1].nome, "Fernanda");
   assert.equal(settings.residents[1].unidadeId, unitId);
   assert.notEqual(settings.residents[1].id, "fernanda");
   assert.equal(settings.residents[1].whatsapp, "");
   assert.equal(settings.residents[1].email, "");
});

test("edita preservando identidade, aceita Inquilino e preserva acentos", () => {
   const context = setup();
   fill(
      context,
      {
         nome: "  Íris da Conceição  ",
         tipo: "inquilino",
         email: "  iris@example.test  ",
      },
      "fernanda",
   );

   assert.equal(context.settings.save(), true);

   const resident = context.settings.residents[0];
   assert.equal(resident.id, "fernanda");
   assert.equal(resident.nome, "Íris da Conceição");
   assert.equal(resident.tipo, "inquilino");
   assert.equal(resident.email, "iris@example.test");
   assert.equal(context.settings.residents.length, 1);
   assert.equal(context.settings.begin("inexistente"), false);
});

for (const [field, value] of [
   ["nome", "   "],
   ["nome", "A"],
   ["nome", "a".repeat(101)],
   ["unidadeId", ""],
   ["unidadeId", "inexistente"],
   ["tipo", ""],
   ["tipo", "outro"],
   ["tipo", "constructor"],
   ["tipo", "__proto__"],
   ["email", "sem-arroba"],
   ["email", "x@@example.test"],
   ["email", "x y@example.test"],
   ["email", "a".repeat(255)],
   ["whatsapp", "123"],
   ["whatsapp", "(11) letras"],
   ["whatsapp", "+33 1234567890"],
   ["whatsapp", "12345678901234567890"],
]) {
   test("valida " + field + ": " + value.slice(0, 16), () => {
      const context = setup();
      const previous = JSON.stringify(context.settings.residents);
      fill(context, { [field]: value });

      assert.equal(context.settings.save(), false);

      assert.ok(context.settings.errors[field]);
      assert.equal(context.settings.draft[field], value);
      assert.equal(JSON.stringify(context.settings.residents), previous);
   });
}

test("normaliza WhatsApp, impede duplicidade e aceita manter o próprio número na edição", () => {
   const context = setup();
   const { settings } = context;
   fill(context, { whatsapp: "(11) 00000-0000" });
   assert.equal(settings.save(), true);
   const resident = settings.residents.at(-1);
   assert.equal(resident.whatsapp, "5511000000000");
   assert.equal(
      settings.formatWhatsapp(resident.whatsapp),
      "+55 (11) 00000-0000",
   );
   fill(context, { whatsapp: "+55 (11) 00000-0000" });

   assert.equal(settings.save(), false);

   assert.match(settings.errors.whatsapp, /já está cadastrado/);
   settings.cancel();
   settings.begin(resident.id);
   assert.equal(settings.save(), true);
   fill(context, { whatsapp: "11 0000-0000" });
   assert.equal(settings.save(), true);
});

test("vínculo acompanha edição da unidade sem alterar mensagens e solicitações históricas", () => {
   const { D, settings } = setup();
   const state = D.initialState();
   const previous = JSON.stringify(state);
   const unitId = settings.residents[0].unidadeId;
   D.unitSettings.begin(unitId);
   D.unitSettings.update("identificacao", "Cobertura B");
   D.unitSettings.update("torre", "A");

   assert.equal(D.unitSettings.save(), true);

   assert.equal(settings.residents[0].unidadeId, unitId);
   assert.equal(settings.unitFor("fernanda").identificacao, "Cobertura B");
   assert.equal(settings.unitFor("fernanda").torre, "A");
   assert.equal(D.residentApto(), "Cobertura B");
   assert.equal(JSON.stringify(state), previous);
});

test("busca por nome, unidade, contato e torre; cópias não alteram o cadastro", () => {
   const context = setup();
   fill(context, {
      nome: "Pessoa teste",
      whatsapp: "11 00000-0000",
      email: "pessoa@example.test",
   });
   context.settings.save();

   assert.equal(context.settings.list("PESSOA").length, 1);

   assert.equal(context.settings.list("84b", "B")[0].id, "fernanda");
   assert.equal(context.settings.list("84b", "A").length, 0);
   assert.equal(context.settings.list("(11) 00000-0000").length, 1);
   assert.equal(context.settings.list("pessoa@example.test").length, 1);
   assert.equal(context.settings.list("inexistente").length, 0);
   const list = context.settings.list();
   list[0].nome = "Alterado externamente";
   assert.notEqual(context.settings.residents[0].nome, list[0].nome);
});

test("cancelamento, tipos inválidos e reinício preservam o cadastro inicial", () => {
   const context = setup();
   const { settings } = context;
   const previous = JSON.stringify(settings.residents);
   settings.begin();
   assert.equal(settings.dirty(), false);
   settings.update("nome", "   ");
   assert.equal(settings.dirty(), false);
   settings.update("nome", "Fictício");
   settings.update("id", "forjado");
   settings.update("__proto__", "forjado");
   settings.update("unidadeId", 1);
   assert.equal(settings.draft.id, null);
   assert.equal(settings.draft.unidadeId, "");
   assert.equal(settings.dirty(), true);

   settings.cancel();

   assert.equal(settings.draft, null);
   assert.equal(JSON.stringify(settings.residents), previous);
   fill(context);
   assert.equal(settings.save(), true);
   settings.reset();
   assert.equal(JSON.stringify(settings.residents), previous);
   assert.equal(JSON.stringify(setup().settings.residents), previous);
});
