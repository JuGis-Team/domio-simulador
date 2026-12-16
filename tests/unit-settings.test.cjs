const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function setup() {
   const context = vm.createContext({ window: {} });
   for (const file of ["engine.js", "data.js", "unit-settings.js"]) {
      vm.runInContext(
         fs.readFileSync(path.join(__dirname, "../js", file), "utf8"),
         context,
      );
   }
   const D = context.window.Domio;
   return { D, settings: D.unitSettings };
}

test("cadastro inicial contém somente unidades citadas e não altera os totais informados", () => {
   const { D, settings } = setup();
   const expected = [
      ...new Set([...D.initialState().cases.map((c) => c.apto), "84B"]),
   ].sort();

   const units = settings.units;

   assert.deepEqual(
      Array.from(units, (u) => u.identificacao).sort(),
      Array.from(expected),
   );
   assert.ok(
      units.every((u) => u.andar === "" && ["A", "B"].includes(u.torre)),
   );
   assert.equal(new Set(units.map((u) => u.id)).size, units.length);
   assert.equal(D.CONDO.unidades, 216);
   assert.equal(D.CONDO.torres, 2);
});

test("cadastra com andar opcional, normaliza espaços e rejeita duplicidade na mesma torre", () => {
   const { settings } = setup();
   const before = settings.units.length;
   settings.begin();
   settings.update("identificacao", "  Cobertura  ");
   settings.update("torre", "A");

   assert.equal(settings.save(), true);

   assert.equal(settings.units.length, before + 1);
   assert.equal(settings.units.at(-1).identificacao, "Cobertura");
   assert.equal(settings.units.at(-1).andar, "");
   settings.begin();
   settings.update("identificacao", " cobertura ");
   settings.update("torre", "A");
   assert.equal(settings.save(), false);
   assert.match(settings.errors.identificacao, /Já existe/);
   assert.equal(settings.draft.identificacao, " cobertura ");
   settings.update("torre", "B");
   assert.equal(settings.save(), true);
});

test("edita preservando o identificador e não modifica mensagens ou solicitações", () => {
   const { D, settings } = setup();
   const previous = JSON.stringify(D.initialState());
   const unit = settings.units.find((u) => u.identificacao === "84B");
   const count = settings.units.length;
   settings.begin(unit.id);
   settings.update("identificacao", "Cobertura B");
   settings.update("andar", " Cobertura ");

   assert.equal(settings.save(), true);

   const saved = settings.units.find((u) => u.id === unit.id);
   assert.equal(saved.identificacao, "Cobertura B");
   assert.equal(saved.andar, "Cobertura");
   assert.equal(settings.units.length, count);
   assert.equal(JSON.stringify(D.initialState()), previous);
   settings.begin(unit.id);
   assert.equal(settings.save(), true);
   assert.equal(settings.begin("inexistente"), false);
});

for (const [field, value] of [
   ["identificacao", "   "],
   ["identificacao", "a".repeat(21)],
   ["torre", ""],
   ["torre", "C"],
   ["torre", "constructor"],
   ["andar", "a".repeat(31)],
]) {
   test("valida " + field + ": " + value.slice(0, 12), () => {
      const { settings } = setup();
      const previous = JSON.stringify(settings.units);
      settings.begin();
      settings.update("identificacao", "Nova");
      settings.update("torre", "A");
      settings.update(field, value);

      assert.equal(settings.save(), false);

      assert.ok(settings.errors[field]);
      assert.equal(JSON.stringify(settings.units), previous);
   });
}

test("cancelamento e reinício limpam o rascunho; uma nova abertura restaura a base", () => {
   const { settings } = setup();
   const previous = JSON.stringify(settings.units);
   settings.begin();
   settings.update("identificacao", "   ");
   assert.equal(settings.dirty(), false);
   settings.update("identificacao", "Nova");
   settings.update("torre", "A");
   assert.equal(settings.dirty(), true);
   settings.update("id", "forjado");
   settings.update("__proto__", "forjado");
   settings.update("andar", 8);
   assert.equal(settings.draft.id, null);
   assert.equal(settings.draft.andar, "");

   settings.cancel();

   assert.equal(settings.draft, null);
   assert.equal(JSON.stringify(settings.units), previous);
   settings.begin();
   settings.update("identificacao", "Nova");
   settings.update("torre", "A");
   settings.save();
   assert.notEqual(JSON.stringify(settings.units), previous);
   settings.reset();
   assert.equal(JSON.stringify(settings.units), previous);
   assert.equal(JSON.stringify(setup().settings.units), previous);
});

test("busca e filtro por torre se combinam sem modificar os cadastros", () => {
   const { settings } = setup();
   const previous = JSON.stringify(settings.units);

   const found = settings.list(" 84b ", "B");

   assert.equal(found.length, 1);
   assert.equal(found[0].identificacao, "84B");
   assert.equal(settings.list("84b", "A").length, 0);
   assert.equal(settings.list("inexistente").length, 0);
   found[0].identificacao = "Alteração externa";
   assert.equal(JSON.stringify(settings.units), previous);
});
