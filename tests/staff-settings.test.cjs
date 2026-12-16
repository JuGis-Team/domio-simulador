const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
function setup() {
   const context = vm.createContext({ window: {} });
   for (const file of ["engine.js", "staff-settings.js"]) {
      vm.runInContext(
         fs.readFileSync(path.join(__dirname, "../js", file), "utf8"),
         context,
      );
   }
   const D = context.window.Domio;
   return { D, settings: D.staffSettings };
}

test("edita apenas os dois profissionais, preservando cargos, ids e encaminhamentos", () => {
   const { D, settings } = setup();
   const operational = JSON.stringify({ staff: D.STAFF, route: D.ROUTE });
   assert.equal(settings.begin("inexistente"), false);
   assert.equal(settings.begin(), true);
   settings.cancel();
   settings.begin("joao");
   settings.update("nome", " João da Silva ");
   settings.update("whatsapp", "(11) 99999-1234");
   settings.update("email", " joao@example.test ");
   settings.update("id", "marcos");
   settings.update("cargo", "Porteiro");

   assert.equal(settings.save(), true);

   assert.equal(settings.professionals.length, 2);
   assert.equal(settings.professionals[0].id, "joao");
   assert.equal(settings.professionals[0].nome, "João da Silva");
   assert.equal(settings.professionals[0].whatsapp, "5511999991234");
   assert.equal(settings.professionals[0].email, "joao@example.test");
   assert.equal(
      JSON.stringify({ staff: D.STAFF, route: D.ROUTE }),
      operational,
   );
   assert.equal(settings.save(), false);
});

for (const [field, value] of [
   ["nome", " "],
   ["nome", "A"],
   ["nome", "a".repeat(101)],
   ["whatsapp", "abc"],
   ["whatsapp", "123"],
   ["email", "inválido"],
   ["email", "a".repeat(255)],
]) {
   test("rejeita valor inválido em " + field + ": " + value.slice(0, 8), () => {
      const { settings } = setup();
      const previous = JSON.stringify(settings.professionals);
      settings.begin("marcos");
      settings.update(field, value);

      assert.equal(settings.save(), false);

      assert.ok(settings.errors[field]);
      assert.equal(settings.draft[field], value);
      assert.equal(JSON.stringify(settings.professionals), previous);
   });
}

test("WhatsApp repetido entre profissionais é rejeitado após normalização", () => {
   const { settings } = setup();
   settings.begin("joao");
   settings.update("whatsapp", "(11) 99999-1234");
   settings.save();
   settings.begin("marcos");
   settings.update("whatsapp", "+55 11 99999-1234");

   assert.equal(settings.save(), false);

   assert.match(settings.errors.whatsapp, /outro profissional/);
   settings.cancel();
   settings.begin("joao");
   assert.equal(settings.save(), true);
});

test("cancelar e resetar preservam a base e contatos opcionais podem ficar vazios", () => {
   const { settings } = setup();
   settings.begin("joao");
   settings.update("nome", "Outro nome");
   assert.equal(settings.dirty(), true);
   settings.cancel();
   assert.equal(settings.professionals[0].nome, "João");
   settings.begin("joao");
   settings.update("nome", "Nome atualizado");
   settings.update("email", "   ");
   assert.equal(settings.save(), true);
   assert.equal(settings.professionals[0].email, "");

   settings.reset();

   assert.equal(settings.professionals[0].nome, "João");
   assert.equal(settings.draft, null);
   assert.equal(setup().settings.professionals[0].nome, "João");
});

test("cria registros administrativos com ids próprios e permite editar seu cargo", () => {
   const { D, settings } = setup();
   const operational = JSON.stringify({ staff: D.STAFF, route: D.ROUTE });
   settings.begin();
   settings.update("nome", " Carla ");
   settings.update("cargo", " Auxiliar de limpeza ");

   assert.equal(settings.save(), true);

   const created = settings.professionals.at(-1);
   assert.equal(created.nome, "Carla");
   assert.equal(created.cargo, "Auxiliar de limpeza");
   assert.equal(Object.hasOwn(D.STAFF, created.id), false);
   settings.begin(created.id);
   settings.update("cargo", "Supervisora de limpeza");
   assert.equal(settings.save(), true);
   assert.equal(settings.professionals.length, 3);
   assert.equal(settings.professionals.at(-1).id, created.id);
   assert.equal(settings.professionals.at(-1).cargo, "Supervisora de limpeza");
   settings.begin();
   settings.update("nome", "Rafael");
   settings.update("cargo", "Jardineiro");
   assert.equal(settings.save(), true);
   assert.notEqual(settings.professionals.at(-1).id, created.id);
   assert.equal(
      JSON.stringify({ staff: D.STAFF, route: D.ROUTE }),
      operational,
   );
});

for (const cargo of ["", " ", "A", "a".repeat(61)]) {
   test(
      "novo profissional rejeita cargo inválido: " + cargo.slice(0, 8),
      () => {
         const { settings } = setup();
         settings.begin();
         settings.update("nome", "Carla");
         settings.update("cargo", cargo);

         assert.equal(settings.save(), false);

         assert.ok(settings.errors.cargo);
         assert.equal(settings.draft.cargo, cargo);
         assert.equal(settings.professionals.length, 2);
      },
   );
}

test("cadastro novo valida contatos, rejeita WhatsApp repetido e pode ser cancelado", () => {
   const { settings } = setup();
   settings.begin("joao");
   settings.update("whatsapp", "11999991234");
   settings.save();
   settings.begin();
   settings.update("nome", "Carla");
   settings.update("cargo", "Limpeza");
   settings.update("whatsapp", "+55 (11) 99999-1234");
   settings.update("email", "inválido");

   assert.equal(settings.save(), false);

   assert.ok(settings.errors.whatsapp);
   assert.ok(settings.errors.email);
   settings.cancel();
   assert.equal(settings.professionals.length, 2);
   settings.begin();
   assert.equal(settings.dirty(), false);
   settings.update("nome", "Carla");
   settings.update("cargo", "Limpeza");
   settings.update("whatsapp", "11988881234");
   settings.update("email", "carla@example.test");
   assert.equal(settings.save(), true);
   assert.equal(settings.professionals.at(-1).whatsapp, "5511988881234");
   settings.reset();
   assert.equal(settings.professionals.length, 2);
});
