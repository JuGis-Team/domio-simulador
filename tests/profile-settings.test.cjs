const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
function setup() {
   const context = vm.createContext({ window: { Domio: {} } });
   vm.runInContext(
      fs.readFileSync(
         path.join(__dirname, "../js/profile-settings.js"),
         "utf8",
      ),
      context,
   );
   return context.window.Domio.profileSettings;
}
test("edita perfil em memória e valida os campos", () => {
   const profile = setup();
   profile.begin();
   profile.update("nome", "Fernanda");
   profile.update("email", "email inválido");
   assert.equal(profile.save(), false);
   assert.ok(profile.errors.email);
   profile.update("email", "fernanda@example.test");
   assert.equal(profile.save(), true);
   assert.equal(profile.values.nome, "Fernanda");
   profile.reset();
   assert.equal(profile.values.nome, "Ricardo");
});
test("simula alteração de senha com validação de confirmação e sem guardá-la", () => {
   const profile = setup();
   profile.beginPassword();
   profile.updatePassword("atual", "senha");
   profile.updatePassword("nova", "12345678");
   profile.updatePassword("confirmacao", "diferente");
   assert.equal(profile.savePassword(), false);
   assert.ok(profile.passwordErrors.confirmacao);
   profile.updatePassword("confirmacao", "12345678");
   assert.equal(profile.savePassword(), true);
   assert.equal(profile.passwordDraft, null);
});
