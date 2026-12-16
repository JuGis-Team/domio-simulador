/* Dômio · navegação e páginas de consulta do painel */
(function () {
   const D = window.Domio;

   /** Cria as telas de navegação reutilizando os ícones e a formatação da interface. */
   D.createPanelNavigation = function ({ icons, esc, cap }) {
      const NAV_ICONS = {
         building:
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21V3h12v18M15 9h6v12H3M7 7h1M11 7h1M7 11h1M11 11h1M7 15h1M11 15h1M7 21v-3h4v3M18 13h.5M18 17h.5"/></svg>',
         chevron:
            '<svg class="p-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
         user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2z"/></svg>',
         logout:
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4H4v16h5M14 7l5 5-5 5M8 12h11"/></svg>',
      };
      const fact = (key, value) =>
         "<div><dt>" + key + "</dt><dd>" + value + "</dd></div>";
      const CONDO_PAGES = {
         geral: {
            title: "Dados gerais",
            description: "Informações do condomínio.",
         },
         unidades: {
            title: "Unidades",
            description: "Organização das unidades por torre.",
         },
         moradores: {
            title: "Moradores",
            description: "Vínculo dos moradores com suas unidades.",
         },
         equipe: {
            title: "Equipe",
            description: "Equipe responsável pelo atendimento do condomínio.",
         },
      };

      function panelSide(s, P) {
         const section = P.section || "pedidos";
         const open = s.cases.filter(D.isOpen).length;
         const condoOpen = P.condoOpen !== false;
         const accountOpen = !!P.accountOpen;
         return (
            '<aside class="p-side"><div class="p-brand"><div class="p-logo"><img src="img/logo.svg" alt="Dômio" width="82" height="28"></div>' +
            '<button class="btn btn-ghost p-mobile-menu" data-panel-menu aria-controls="panel-navigation" aria-expanded="' +
            !!P.menuOpen +
            '">Menu</button></div>' +
            '<div id="panel-navigation" class="p-nav-menu' +
            (P.menuOpen ? " is-open" : "") +
            '">' +
            '<div class="p-nav-scroll"><div class="p-condo">' +
            esc(D.CONDO.nome) +
            "<small>Condomínio atual</small></div>" +
            '<nav class="p-primary-nav" aria-label="Navegação principal">' +
            '<button class="p-nav' +
            (section === "pedidos" ? " on" : "") +
            '" data-nav="pedidos"' +
            (section === "pedidos" ? ' aria-current="page"' : "") +
            ">" +
            icons.inbox +
            'Solicitações<span class="count">' +
            open +
            "</span></button>" +
            '<button class="p-nav" disabled title="Indisponível nesta versão">' +
            icons.box +
            'Encomendas<span class="p-soon">Em breve</span></button>' +
            '<button class="p-nav" disabled title="Indisponível nesta versão">' +
            icons.chart +
            'Relatórios<span class="p-soon">Em breve</span></button></nav>' +
            '<section class="p-condo-section" aria-label="Condomínio"><button class="p-nav p-condo-toggle" data-panel-group aria-controls="condo-navigation" aria-expanded="' +
            condoOpen +
            '">' +
            NAV_ICONS.building +
            "<span>Condomínio</span>" +
            NAV_ICONS.chevron +
            "</button>" +
            '<nav id="condo-navigation" class="p-subnav" aria-label="Cadastros do condomínio"' +
            (condoOpen ? "" : " hidden") +
            ">" +
            Object.entries(CONDO_PAGES)
               .map(([key, page]) => {
                  const active =
                     section === "condominio" && (P.page || "geral") === key;
                  return (
                     '<button class="p-nav' +
                     (active ? " on" : "") +
                     '" data-condo-page="' +
                     key +
                     '"' +
                     (active ? ' aria-current="page"' : "") +
                     ">" +
                     page.title +
                     "</button>"
                  );
               })
               .join("") +
            "</nav></section></div>" +
            '<div class="p-account"><div id="panel-account-menu" class="p-account-menu" role="group" aria-label="Minha conta"' +
            (accountOpen ? "" : " hidden") +
            ">" +
            '<button class="p-nav' +
            (section === "perfil" ? " on" : "") +
            '" data-nav="perfil"' +
            (section === "perfil" ? ' aria-current="page"' : "") +
            ">" +
            NAV_ICONS.user +
            "Meu perfil</button>" +
            '<button class="p-nav" data-panel-logout>' +
            NAV_ICONS.logout +
            "Sair</button></div>" +
            '<button class="p-user' +
            (section === "perfil" ? " on" : "") +
            '" data-panel-account aria-controls="panel-account-menu" aria-expanded="' +
            accountOpen +
            '"><i aria-hidden="true">SI</i><span><b>Síndico</b><small>Minha conta</small></span>' +
            NAV_ICONS.chevron +
            "</button>" +
            "</div></div></aside>"
         );
      }

      function panelGeneral(P) {
         const settings = D.condoSettings;
         const draft = settings.draft;
         const feedback = P.notice
            ? '<p class="p-feedback" role="status">' + esc(P.notice) + "</p>"
            : "";
         const totals =
            '<div class="card"><h3>Estrutura do condomínio</h3><dl class="facts">' +
            fact("Torres informadas", D.CONDO.torres) +
            fact("Unidades informadas", D.CONDO.unidades) +
            '</dl><p class="p-description">Consulte a seção Unidades para ver as informações da estrutura.</p></div>';
         if (!draft) {
            return (
               feedback +
               '<div class="card"><div class="p-card-heading"><h3>' +
               esc(D.CONDO.nome) +
               '</h3><button class="btn btn-primary p-edit-data" data-condo-edit>Editar dados</button></div><dl class="facts">' +
               Object.entries(settings.fields)
                  .filter(([key]) => key !== "nome")
                  .map(([key, field]) =>
                     fact(
                        field.label,
                        esc(
                           (key === "cep"
                              ? settings.formatCep(D.CONDO[key])
                              : D.CONDO[key]) || "Não informado",
                        ),
                     ),
                  )
                  .join("") +
               "</dl></div>" +
               totals
            );
         }
         const controls = Object.entries(settings.fields)
            .map(([key, field]) => {
               const error = settings.errors[key];
               const attributes =
                  ' id="condo-' +
                  key +
                  '" name="' +
                  key +
                  '"' +
                  (field.required ? " required" : "") +
                  (error
                     ? ' aria-invalid="true" aria-describedby="condo-error-' +
                       key +
                       '"'
                     : "");
               const control =
                  key === "uf"
                     ? "<select" +
                       attributes +
                       '><option value="">Selecione</option>' +
                       settings.ufs
                          .map(
                             (uf) =>
                                '<option value="' +
                                uf +
                                '"' +
                                (draft.uf === uf ? " selected" : "") +
                                ">" +
                                uf +
                                "</option>",
                          )
                          .join("") +
                       "</select>"
                     : '<input type="text"' +
                       attributes +
                       (field.max ? ' maxlength="' + field.max + '"' : "") +
                       (key === "cep"
                          ? ' inputmode="numeric" autocomplete="postal-code"'
                          : "") +
                       ' value="' +
                       esc(
                          key === "cep"
                             ? settings.formatCep(draft[key])
                             : draft[key],
                       ) +
                       '">';
               return (
                  '<div class="p-field"><label for="condo-' +
                  key +
                  '">' +
                  field.label +
                  (field.required
                     ? ' <span aria-hidden="true">*</span>'
                     : " <small>(opcional)</small>") +
                  "</label>" +
                  control +
                  (error
                     ? '<p class="p-field-error" id="condo-error-' +
                       key +
                       '">' +
                       esc(error) +
                       "</p>"
                     : "") +
                  "</div>"
               );
            })
            .join("");
         return (
            '<form class="card p-condo-form" data-condo-form novalidate><h3>Editar dados do condomínio</h3><p class="p-description">Os campos com * são obrigatórios.</p><div class="p-fields">' +
            controls +
            '</div><div class="p-form-actions"><button class="btn btn-ghost" type="button" data-condo-cancel>Cancelar</button><button class="btn btn-primary" type="submit">Salvar alterações</button></div></form>' +
            totals
         );
      }

      function panelCondo(P) {
         const key = P.page || "geral";
         const page = CONDO_PAGES[key] || CONDO_PAGES.geral;
         let content;
         if (key === "unidades") {
            content =
               '<div class="card"><h3>Unidades do condomínio</h3><dl class="facts">' +
               fact("Total de unidades", D.CONDO.unidades) +
               fact("Torres", D.CONDO.torres) +
               "</dl><p>O detalhamento das unidades por torre ainda não foi cadastrado.</p></div>";
         } else if (key === "moradores") {
            content =
               '<div class="card"><h3>Moradora vinculada ao atendimento</h3><dl class="facts">' +
               fact("Moradora", "Fernanda") +
               fact("Unidade", "84B · Torre B") +
               fact("Canal de atendimento", "WhatsApp") +
               "</dl></div>";
         } else if (key === "equipe") {
            content = Object.values(D.STAFF)
               .map(
                  (staff) =>
                     '<div class="card"><h3>' +
                     esc(staff.label) +
                     '</h3><dl class="facts">' +
                     fact("Área", esc(cap(staff.area))) +
                     fact("Canal de atendimento", "WhatsApp") +
                     "</dl></div>",
               )
               .join("");
         } else {
            content = panelGeneral(P);
         }
         return (
            '<div class="p-h"><h2>Condomínio · ' +
            page.title +
            '</h2></div><p class="p-description">' +
            page.description +
            '</p><div class="p-admin-content">' +
            content +
            "</div>"
         );
      }

      function panelProfile() {
         return (
            '<div class="p-h"><h2>Perfil</h2></div><div class="card"><h3>Dados do perfil</h3><dl class="facts">' +
            fact("Perfil de acesso", "Síndico") +
            fact("Condomínio", esc(D.CONDO.nome)) +
            fact("Cidade", esc(D.CONDO.cidade)) +
            "</dl></div>" +
            '<div class="p-profile-actions">' +
            '<button class="btn btn-ghost" data-panel-logout>Sair</button></div>'
         );
      }

      function panelPageInfo(signedIn, P) {
         if (!signedIn) {
            return {
               title: "Acesso encerrado",
               why: "Você saiu do painel do síndico.",
               todo: "Use <b>Entrar novamente</b> para voltar ao painel. As solicitações continuam disponíveis.",
            };
         }
         if (P.section === "perfil") {
            return {
               title: "Perfil",
               why: "Dados do perfil do síndico e opção de sair do painel.",
               todo: "Consulte os dados do perfil ou escolha <b>Sair</b>. Use o menu para voltar às solicitações ou consultar o condomínio.",
            };
         }
         if (P.section === "condominio") {
            const page = CONDO_PAGES[P.page] || CONDO_PAGES.geral;
            return {
               title: "Condomínio · " + page.title,
               why: page.description,
               todo:
                  P.page === "geral" && D.condoSettings.draft
                     ? "Edite os dados e escolha <b>Salvar alterações</b> ou <b>Cancelar</b>."
                     : "Use o menu de <b>Condomínio</b> para consultar Dados gerais, Unidades, Moradores ou Equipe. Para acompanhar os atendimentos, volte a <b>Solicitações</b>.",
            };
         }
         return null;
      }

      return {
         pages: CONDO_PAGES,
         sidebar: panelSide,
         condo: panelCondo,
         profile: panelProfile,
         info: panelPageInfo,
      };
   };
})();
