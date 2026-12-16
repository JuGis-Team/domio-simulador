const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
function setup() {
   const context = vm.createContext({ window: { Domio: {} } });
   vm.runInContext(
      fs.readFileSync(path.join(__dirname, "../js/panel-login.js"), "utf8"),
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
   return context.window.Domio.createPanelLogin({ esc });
}

test("login começa inativo e bloqueia envio durante o loading", () => {
   const login = setup();
   assert.equal(login.phase, "idle");
   login.logout();
   login.update("email", "gestao@domio.test");
   login.update("password", "Domio123!");

   assert.equal(login.submit(), false);

   assert.equal(login.phase, "loading");
   assert.match(login.render(), /aria-busy="true"/);
});

for (const [email, password] of [
   ["", ""],
   ["inválido", "teste"],
   ["qualquer coisa", ""],
   ["", "qualquer senha"],
]) {
   test(
      "permite entrar com valores livres: " + JSON.stringify([email, password]),
      () => {
         const login = setup();
         login.logout();
         login.ready();
         login.update("email", email);
         login.update("password", password);

         const accepted = login.submit();

         assert.equal(accepted, true);
         assert.equal(login.phase, "idle");
         assert.match(
            login.render(),
            /name="password" type="password" value=""/,
         );
      },
   );
}

test("mostrar senha e orientação de recuperação não autenticam e limpam a senha", () => {
   const login = setup();
   login.logout();
   login.ready();
   login.update("password", "SenhaTeste");
   login.toggle();
   assert.match(login.render(), /name="password" type="text"/);

   login.help();

   assert.equal(login.phase, "help");
   assert.match(login.render(), /fale com a administradora/);
   assert.doesNotMatch(login.render(), /SenhaTeste/);
   assert.equal(login.submit(), false);
   login.back();
   assert.match(login.render(), /name="password" type="password" value=""/);
});

test("campos aparecem preenchidos após o loading, sem dicas nem validação nativa", () => {
   const login = setup();
   login.logout();

   login.ready();

   const html = login.render();
   assert.equal(login.phase, "login");
   assert.match(html, /name="email" type="email" value="gestao@domio.test"/);
   assert.match(html, /name="password" type="password" value="Domio123!"/);
   assert.match(html, /data-login-form novalidate/);
   assert.doesNotMatch(
      html,
      /Para testar|Preencher acesso|p-login-demo|required|maxlength|aria-invalid/,
   );
   assert.doesNotMatch(
      login.info().todo,
      /gestao@|Domio123|fictício|demonstração/,
   );
   assert.equal(login.submit(), true);
});

test("cada saída preenche novamente os campos sem conservar valores digitados", () => {
   const login = setup();
   login.logout();
   login.ready();
   login.update("email", "outro");
   login.update("password", "outra");
   login.submit();

   login.logout();
   login.ready();

   assert.match(login.render(), /value="gestao@domio.test"/);
   assert.match(login.render(), /value="Domio123!"/);
});
