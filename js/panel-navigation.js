/* Dômio · navegação e páginas de consulta do painel */
(function () {
   const D = window.Domio;

   /** Cria as telas de navegação reutilizando os ícones e a formatação da interface. */
   D.createPanelNavigation = function ({ icons, esc, cap }) {
      const fields = D.createPanelFields({ esc });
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
            '" aria-label="Abrir menu de navegação"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button></div>' +
            (P.menuOpen
               ? '<button class="p-menu-backdrop" data-panel-menu-close aria-label="Fechar menu de navegação"></button>'
               : "") +
            '<div id="panel-navigation" class="p-nav-menu' +
            (P.menuOpen ? " is-open" : "") +
            '"' +
            (P.menuOpen
               ? ' role="dialog" aria-modal="true" aria-label="Menu de navegação"'
               : "") +
            '><div class="p-menu-header"><strong>Menu</strong><button class="p-menu-close" data-panel-menu-close aria-label="Fechar menu de navegação"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>' +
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
            '<span class="p-account-divider" aria-hidden="true"></span><button class="p-nav p-nav-logout" data-panel-logout>' +
            NAV_ICONS.logout +
            "Sair</button></div>" +
            '<button class="p-user' +
            (section === "perfil" ? " on" : "") +
            '" data-panel-account aria-controls="panel-account-menu" aria-expanded="' +
            accountOpen +
            '"><i aria-hidden="true">SI</i><span><b>' +
            esc(D.profileSettings.values.nome) +
            "</b><small>Minha conta</small></span>" +
            NAV_ICONS.chevron +
            "</button>" +
            "</div></div></aside>"
         );
      }

      function panelGeneral() {
         const settings = D.condoSettings;
         const draft = settings.draft;
         const totals =
            '<div class="card"><h3>Estrutura do condomínio</h3><dl class="facts">' +
            fact("Torres informadas", D.CONDO.torres) +
            fact("Unidades informadas", D.CONDO.unidades) +
            fact("Unidades cadastradas", D.unitSettings.units.length) +
            '</dl><p class="p-description">Consulte a seção Unidades para ver as informações da estrutura.</p></div>';
         if (!draft) {
            return (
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
            .map(([key, definition]) =>
               fields.field({
                  id: "condo-" + key,
                  name: key,
                  ...definition,
                  value:
                     key === "cep"
                        ? settings.formatCep(draft[key])
                        : draft[key],
                  error: settings.errors[key],
                  options:
                     key === "uf"
                        ? settings.ufs.map((uf) => [uf, uf])
                        : undefined,
                  inputmode: key === "cep" ? "numeric" : undefined,
                  autocomplete: key === "cep" ? "postal-code" : undefined,
               }),
            )
            .join("");
         return (
            '<form class="card p-condo-form" data-condo-form novalidate><h3>Editar dados do condomínio</h3><p class="p-description">Os campos com * são obrigatórios.</p><div class="p-fields">' +
            controls +
            '</div><div class="p-form-actions"><button class="btn btn-ghost" type="button" data-condo-cancel>Cancelar</button><button class="btn btn-primary" type="submit">Salvar alterações</button></div></form>' +
            totals
         );
      }

      function panelUnits(P) {
         const settings = D.unitSettings;
         const draft = settings.draft;
         if (draft) {
            const controls = Object.entries(settings.fields)
               .map(([key, definition]) =>
                  fields.field({
                     id: "unit-" + key,
                     name: key,
                     ...definition,
                     value: draft[key],
                     error: settings.errors[key],
                     options:
                        key === "torre"
                           ? settings.towers.map((tower) => [
                                tower,
                                "Torre " + tower,
                             ])
                           : undefined,
                  }),
               )
               .join("");
            return (
               '<form class="card p-condo-form" data-unit-form novalidate><h3>' +
               (draft.id ? "Editar unidade" : "Nova unidade") +
               '</h3><p class="p-description">Os campos com * são obrigatórios.</p><div class="p-fields">' +
               controls +
               '</div><div class="p-form-actions"><button class="btn btn-ghost" type="button" data-unit-cancel>Cancelar</button>' +
               '<button class="btn btn-primary" type="submit">' +
               (draft.id ? "Salvar alterações" : "Cadastrar unidade") +
               "</button></div></form>"
            );
         }
         const units = settings.list(P.unitSearch || "", P.unitTower || "");
         const rows = units
            .map(
               (unit) =>
                  '<tr><th scope="row">' +
                  esc(unit.identificacao) +
                  '</th><td data-label="Torre">Torre ' +
                  esc(unit.torre) +
                  '</td><td data-label="Andar">' +
                  esc(unit.andar || "Não informado") +
                  '</td><td data-label="Ações"><button class="btn btn-ghost p-edit-data" data-unit-edit="' +
                  unit.id +
                  '" aria-label="Editar unidade ' +
                  esc(unit.identificacao) +
                  ", Torre " +
                  esc(unit.torre) +
                  '">Editar</button></td></tr>',
            )
            .join("");
         return (
            '<div class="card"><div class="p-card-heading"><h3>Unidades cadastradas</h3>' +
            '<button class="btn btn-primary p-edit-data" data-unit-new>Cadastrar unidade</button></div><dl class="facts">' +
            fact("Unidades cadastradas", settings.units.length) +
            fact("Total informado do condomínio", D.CONDO.unidades) +
            '</dl><div class="p-unit-filters p-fields"><div class="p-field"><label for="unit-search">Buscar unidade</label>' +
            '<input type="search" id="unit-search" data-unit-search maxlength="80" placeholder="Identificação da unidade" value="' +
            esc(P.unitSearch || "") +
            '"></div>' +
            fields.field({
               id: "unit-tower",
               label: "Torre",
               value: P.unitTower || "",
               options: settings.towers.map((tower) => [
                  tower,
                  "Torre " + tower,
               ]),
               placeholder: "Todas as torres",
               dataAttribute: "data-unit-tower",
               optional: false,
            }) +
            "</div>" +
            (rows
               ? '<div class="p-unit-table"><table><caption>Unidades cadastradas no condomínio</caption><thead><tr><th scope="col">Unidade</th><th scope="col">Torre</th><th scope="col">Andar</th><th scope="col">Ações</th></tr></thead><tbody>' +
                 rows +
                 "</tbody></table></div>"
               : '<p class="empty">' +
                 (settings.units.length
                    ? "Nenhuma unidade encontrada para os filtros selecionados."
                    : "Nenhuma unidade cadastrada. Cadastre a primeira unidade para começar.") +
                 "</p>") +
            "</div>"
         );
      }

      function panelResidents(P) {
         const settings = D.residentSettings;
         const draft = settings.draft;
         const units = D.unitSettings.list();
         const unitLabel = (unit) =>
            unit
               ? unit.identificacao + " · Torre " + unit.torre
               : "Unidade indisponível";
         if (draft) {
            const controls = Object.entries(settings.fields)
               .map(([key, definition]) =>
                  fields.field({
                     id: "resident-" + key,
                     name: key,
                     ...definition,
                     value: draft[key],
                     error: settings.errors[key],
                     type:
                        key === "email"
                           ? "email"
                           : key === "whatsapp"
                             ? "tel"
                             : "text",
                     options:
                        key === "unidadeId"
                           ? units.map((unit) => [unit.id, unitLabel(unit)])
                           : key === "tipo"
                             ? Object.entries(settings.types)
                             : undefined,
                  }),
               )
               .join("");
            return (
               '<form class="card p-condo-form" data-resident-form novalidate><h3>' +
               (draft.id ? "Editar morador" : "Novo morador") +
               '</h3><p class="p-description">Os campos com * são obrigatórios. Use apenas dados fictícios.</p>' +
               (!units.length
                  ? '<p>Nenhuma unidade cadastrada. <button class="btn btn-ghost" type="button" data-condo-page="unidades">Ir para Unidades</button></p>'
                  : "") +
               '<div class="p-fields">' +
               controls +
               '</div><div class="p-form-actions"><button class="btn btn-ghost" type="button" data-resident-cancel>Cancelar</button>' +
               '<button class="btn btn-primary" type="submit">' +
               (draft.id ? "Salvar alterações" : "Cadastrar morador") +
               "</button></div></form>"
            );
         }
         const residents = settings.list(
            P.residentSearch || "",
            P.residentTower || "",
         );
         const rows = residents
            .map(
               (resident) =>
                  '<tr><th scope="row">' +
                  esc(resident.nome) +
                  '</th><td data-label="Unidade">' +
                  esc(unitLabel(settings.unitFor(resident.id))) +
                  '</td><td data-label="Tipo">' +
                  esc(settings.types[resident.tipo]) +
                  '</td><td data-label="WhatsApp">' +
                  esc(
                     settings.formatWhatsapp(resident.whatsapp) ||
                        "Não informado",
                  ) +
                  '</td><td data-label="E-mail">' +
                  esc(resident.email || "Não informado") +
                  '</td><td data-label="Ações"><button class="btn btn-ghost p-edit-data" data-resident-edit="' +
                  resident.id +
                  '" aria-label="Editar morador ' +
                  esc(resident.nome) +
                  '">Editar</button></td></tr>',
            )
            .join("");
         return (
            '<div class="card"><div class="p-card-heading"><h3>Moradores cadastrados</h3><button class="btn btn-primary p-edit-data" data-resident-new>Cadastrar morador</button></div>' +
            '<div class="p-unit-filters p-fields"><div class="p-field"><label for="resident-search">Buscar morador</label><input type="search" id="resident-search" data-resident-search maxlength="100" placeholder="Nome, unidade ou WhatsApp" value="' +
            esc(P.residentSearch || "") +
            '"></div>' +
            fields.field({
               id: "resident-tower",
               label: "Torre",
               value: P.residentTower || "",
               options: D.unitSettings.towers.map((tower) => [
                  tower,
                  "Torre " + tower,
               ]),
               placeholder: "Todas as torres",
               dataAttribute: "data-resident-tower",
               optional: false,
            }) +
            "</div>" +
            (rows
               ? '<div class="p-unit-table p-resident-table"><table><caption>Moradores e unidades vinculadas</caption><thead><tr><th scope="col">Nome</th><th scope="col">Unidade</th><th scope="col">Tipo</th><th scope="col">WhatsApp</th><th scope="col">E-mail</th><th scope="col">Ações</th></tr></thead><tbody>' +
                 rows +
                 "</tbody></table></div>"
               : '<p class="empty">' +
                 (settings.residents.length
                    ? "Nenhum morador encontrado para os filtros selecionados."
                    : "Nenhum morador cadastrado.") +
                 "</p>") +
            "</div>"
         );
      }

      function panelStaff() {
         const settings = D.staffSettings;
         const draft = settings.draft;
         if (draft) {
            const role = D.STAFF[draft.id];
            const controls = Object.entries(settings.fields)
               .filter(([key]) => key !== "cargo" || !role)
               .map(([key, definition]) =>
                  fields.field({
                     id: "staff-" + key,
                     name: key,
                     ...definition,
                     value: draft[key],
                     error: settings.errors[key],
                     type:
                        key === "email"
                           ? "email"
                           : key === "whatsapp"
                             ? "tel"
                             : "text",
                  }),
               )
               .join("");
            return (
               '<form class="card p-condo-form" data-staff-form novalidate><h3>' +
               (draft.id ? "Editar profissional" : "Novo profissional") +
               "</h3>" +
               (role
                  ? '<dl class="facts">' +
                    fact("Cargo", esc(role.label)) +
                    fact("Área", esc(cap(role.area))) +
                    "</dl>"
                  : "") +
               '<p class="p-description">Os campos com * são obrigatórios. Use apenas dados fictícios.</p><div class="p-fields">' +
               controls +
               '</div><div class="p-form-actions"><button class="btn btn-ghost" type="button" data-staff-cancel>Cancelar</button><button class="btn btn-primary" type="submit">' +
               (draft.id ? "Salvar alterações" : "Cadastrar profissional") +
               "</button></div></form>"
            );
         }
         const rows = settings.professionals
            .map(
               (person) =>
                  '<tr><th scope="row">' +
                  esc(D.STAFF[person.id]?.label || person.cargo) +
                  '</th><td data-label="Nome">' +
                  esc(person.nome) +
                  '</td><td data-label="WhatsApp">' +
                  esc(
                     D.residentSettings.formatWhatsapp(person.whatsapp) ||
                        "Não informado",
                  ) +
                  '</td><td data-label="E-mail">' +
                  esc(person.email || "Não informado") +
                  '</td><td data-label="Ações"><button class="btn btn-ghost p-edit-data" data-staff-edit="' +
                  person.id +
                  '" aria-label="Editar profissional ' +
                  esc(person.nome) +
                  '">Editar</button></td></tr>',
            )
            .join("");
         return (
            '<div class="card"><div class="p-card-heading"><h3>Profissionais da equipe</h3><button class="btn btn-primary p-edit-data" data-staff-new>Cadastrar profissional</button></div><div class="p-unit-table"><table><caption>Profissionais do condomínio</caption><thead><tr><th scope="col">Cargo</th><th scope="col">Nome</th><th scope="col">WhatsApp</th><th scope="col">E-mail</th><th scope="col">Ações</th></tr></thead><tbody>' +
            rows +
            "</tbody></table></div></div>"
         );
      }

      function panelCondo(P) {
         const key = P.page || "geral";
         const page = CONDO_PAGES[key] || CONDO_PAGES.geral;
         let content;
         if (key === "unidades") {
            content = panelUnits(P);
         } else if (key === "moradores") {
            content = panelResidents(P);
         } else if (key === "equipe") {
            content = panelStaff();
         } else {
            content = panelGeneral();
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
         const settings = D.profileSettings;
         const draft = settings.draft;
         const profile = settings.values;
         if (draft) {
            const controls = Object.entries(settings.fields)
               .map(([key, definition]) =>
                  fields.field({
                     id: "profile-" + key,
                     name: key,
                     ...definition,
                     value: draft[key],
                     error: settings.errors[key],
                     type:
                        key === "email"
                           ? "email"
                           : key === "whatsapp"
                             ? "tel"
                             : "text",
                     autocomplete:
                        key === "email"
                           ? "email"
                           : key === "whatsapp"
                             ? "tel"
                             : "name",
                  }),
               )
               .join("");
            return (
               '<div class="p-h"><h2>Meu perfil</h2></div><form class="card p-condo-form" data-profile-form novalidate><h3>Dados do perfil</h3><p class="p-description">Os dados são mantidos nesta sessão.</p><div class="p-fields">' +
               controls +
               '</div><dl class="facts">' +
               fact("Perfil de acesso", "Síndico") +
               fact("Condomínio", esc(D.CONDO.nome)) +
               '</dl><div class="p-form-actions"><button class="btn btn-ghost" type="button" data-profile-cancel>Cancelar</button><button class="btn btn-primary" type="submit">Salvar alterações</button></div></form>'
            );
         }
         const passwordDraft = settings.passwordDraft;
         const passwordForm = passwordDraft
            ? '<form class="card p-condo-form" data-profile-password-form novalidate><h3>Alterar senha</h3><p class="p-description">Simulação de alteração. A senha de acesso não será modificada.</p><div class="p-fields">' +
              [
                 ["atual", "Senha atual"],
                 ["nova", "Nova senha"],
                 ["confirmacao", "Confirmar nova senha"],
              ]
                 .map(([key, label]) =>
                    fields.field({
                       id: "profile-password-" + key,
                       name: key,
                       label,
                       value: passwordDraft[key],
                       error: settings.passwordErrors[key],
                       type: "password",
                       autocomplete: "off",
                       max: 128,
                    }),
                 )
                 .join("") +
              '</div><div class="p-form-actions"><button class="btn btn-ghost" type="button" data-profile-password-cancel>Cancelar</button><button class="btn btn-primary" type="submit">Confirmar alteração</button></div></form>'
            : '<div class="card"><div class="p-card-heading"><h3>Dados do meu perfil</h3><div class="p-form-actions"><button class="btn btn-primary" data-profile-edit>Editar dados</button><button class="btn btn-ghost" data-profile-password>Alterar senha</button></div></div><dl class="facts">' +
              fact("Nome", esc(profile.nome)) +
              fact("E-mail", esc(profile.email)) +
              fact("WhatsApp", esc(profile.whatsapp || "Não informado")) +
              fact("Perfil de acesso", "Síndico") +
              fact("Condomínio", esc(D.CONDO.nome)) +
              "</dl></div>";
         return '<div class="p-h"><h2>Meu perfil</h2></div>' + passwordForm;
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
               title: "Meu perfil",
               why: "Dados pessoais e de acesso.",
               todo: D.profileSettings.draft
                  ? "Edite os dados e escolha <b>Salvar alterações</b> ou <b>Cancelar</b>."
                  : D.profileSettings.passwordDraft
                    ? "Preencha os campos para simular a alteração de senha ou escolha <b>Cancelar</b>."
                    : "Consulte ou edite seus dados e simule a alteração de senha.",
            };
         }
         if (P.section === "condominio") {
            const page = CONDO_PAGES[P.page] || CONDO_PAGES.geral;
            return {
               title: "Condomínio · " + page.title,
               why: page.description,
               todo:
                  P.page === "equipe"
                     ? D.staffSettings.draft
                        ? D.staffSettings.draft.id
                           ? "Edite os dados e escolha <b>Salvar alterações</b> ou <b>Cancelar</b>."
                           : "Preencha os dados e escolha <b>Cadastrar profissional</b> ou <b>Cancelar</b>."
                        : "Escolha <b>Cadastrar profissional</b> para um novo cadastro administrativo ou <b>Editar</b> para atualizar um registro."
                     : P.page === "moradores"
                       ? D.residentSettings.draft
                          ? "Preencha os dados do morador e salve ou escolha <b>Cancelar</b>."
                          : "Busque um morador, filtre por torre ou escolha <b>Cadastrar morador</b>. Use <b>Editar</b> para atualizar os dados e o vínculo com a unidade."
                       : P.page === "unidades"
                         ? D.unitSettings.draft
                            ? "Preencha a unidade e salve ou escolha <b>Cancelar</b>."
                            : "Busque uma unidade, filtre por torre ou escolha <b>Cadastrar unidade</b>. Use <b>Editar</b> para atualizar um cadastro."
                         : P.page === "geral" && D.condoSettings.draft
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
