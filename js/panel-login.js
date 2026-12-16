/* Dômio · acesso de demonstração mantido apenas em memória. */
(function () {
   const D = window.Domio;
   /** O acesso inicial continua liberado; o formulário é usado somente após Sair. */
   D.createPanelLogin = function ({ esc }) {
      const initialValues = {
         email: "gestao@domio.test",
         password: "Domio123!",
      };
      let phase = "idle";
      let email = "";
      let password = "";
      let visible = false;
      function reset() {
         phase = "idle";
         email = "";
         password = "";
         visible = false;
      }
      return {
         get phase() {
            return phase;
         },
         reset,
         logout() {
            reset();
            phase = "loading";
         },
         ready() {
            if (phase === "loading") {
               email = initialValues.email;
               password = initialValues.password;
               phase = "login";
            }
         },
         update(key, value) {
            if (phase !== "login" || typeof value !== "string") {
               return;
            }
            if (key === "email") {
               email = value;
            }
            if (key === "password") {
               password = value;
            }
         },
         toggle() {
            if (phase === "login") {
               visible = !visible;
            }
         },
         help() {
            if (phase === "login") {
               password = "";
               visible = false;
               phase = "help";
            }
         },
         back() {
            if (phase === "help") {
               phase = "login";
            }
         },
         submit() {
            if (phase !== "login") {
               return false;
            }
            reset();
            return true;
         },
         info() {
            return phase === "loading"
               ? {
                    title: "Encerrando acesso",
                    why: "A saída do painel está em andamento.",
                    todo: "Aguarde um instante.",
                 }
               : {
                    title: "Painel de gestão",
                    why: "Entre novamente para acessar o painel.",
                    todo:
                       phase === "help"
                          ? "Consulte a orientação e escolha <b>Voltar ao login</b>."
                          : "Toque em <b>Entrar novamente</b> para acessar o painel.",
                 };
         },
         render() {
            if (phase === "loading") {
               return '<div class="p-login-loading" role="status" aria-live="polite" aria-busy="true"><span class="p-login-spinner" aria-hidden="true"></span><h2>Saindo do painel…</h2><p>Aguarde um instante.</p></div>';
            }
            const field = (key, label, type, value) =>
               '<div class="p-field"><label for="login-' +
               key +
               '">' +
               label +
               '</label><input id="login-' +
               key +
               '" name="' +
               key +
               '" type="' +
               type +
               '" value="' +
               esc(value) +
               '" autocomplete="off">' +
               "</div>";
            return (
               '<div class="p-login"><section class="p-login-brand"><img src="img/logo.svg" alt="Dômio" width="148" height="50"><div><h2>Em que pé está cada pedido do prédio.</h2><p>Os moradores pedem pelo WhatsApp. Você acompanha tudo aqui: quem assumiu, para quando é e se o morador já foi avisado.</p></div><small>Dômio · Painel de gestão</small></section><section class="p-login-access">' +
               (phase === "help"
                  ? '<div><h2>Recuperar acesso</h2><p>Para recuperar seu acesso, fale com a administradora do condomínio.</p><button class="btn btn-primary" data-login-back>Voltar ao login</button></div>'
                  : '<form data-login-form novalidate><h2>Entrar no painel</h2><p>Use o e-mail cadastrado pela administradora.</p><p class="p-login-exit">Você saiu do painel.</p>' +
                    field("email", "E-mail", "email", email) +
                    field(
                       "password",
                       "Senha",
                       visible ? "text" : "password",
                       password,
                    ) +
                    '<div class="p-login-tools"><button class="link" type="button" data-login-toggle aria-pressed="' +
                    visible +
                    '">' +
                    (visible ? "Ocultar senha" : "Mostrar senha") +
                    '</button><button class="link" type="button" data-login-help>Esqueci a senha</button></div><button class="btn btn-primary" type="submit" data-panel-login>Entrar novamente</button><small>Primeiro acesso? Peça o convite à administradora do condomínio.</small></form>') +
               "</section></div>"
            );
         },
      };
   };
})();
