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

      function panelUnits(P) {
         const settings = D.unitSettings;
         const draft = settings.draft;
         if (draft) {
            const controls = Object.entries(settings.fields)
               .map(([key, field]) => {
                  const error = settings.errors[key];
                  const attributes =
                     ' id="unit-' +
                     key +
                     '" name="' +
                     key +
                     '"' +
                     (field.required ? " required" : "") +
                     (error
                        ? ' aria-invalid="true" aria-describedby="unit-error-' +
                          key +
                          '"'
                        : "");
                  const control =
                     key === "torre"
                        ? "<select" +
                          attributes +
                          '><option value="">Selecione</option>' +
                          settings.towers
                             .map(
                                (tower) =>
                                   '<option value="' +
                                   tower +
                                   '"' +
                                   (draft.torre === tower ? " selected" : "") +
                                   ">Torre " +
                                   tower +
                                   "</option>",
                             )
                             .join("") +
                          "</select>"
                        : '<input type="text"' +
                          attributes +
                          ' maxlength="' +
                          field.max +
                          '" value="' +
                          esc(draft[key]) +
                          '">';
                  return (
                     '<div class="p-field"><label for="unit-' +
                     key +
                     '">' +
                     field.label +
                     (field.required
                        ? ' <span aria-hidden="true">*</span>'
                        : " <small>(opcional)</small>") +
                     "</label>" +
                     control +
                     (error
                        ? '<p class="p-field-error" id="unit-error-' +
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
               '<button class="back" data-unit-back>← Voltar para Unidades</button>' +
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
                  "</th><td>Torre " +
                  esc(unit.torre) +
                  "</td><td>" +
                  esc(unit.andar || "Não informado") +
                  '</td><td><button class="btn btn-ghost p-edit-data" data-unit-edit="' +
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
            '<div class="p-field"><label for="unit-tower">Torre</label><select id="unit-tower" data-unit-tower><option value="">Todas as torres</option>' +
            settings.towers
               .map(
                  (tower) =>
                     '<option value="' +
                     tower +
                     '"' +
                     (P.unitTower === tower ? " selected" : "") +
                     ">Torre " +
                     tower +
                     "</option>",
               )
               .join("") +
            "</select></div></div>" +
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
               .map(([key, field]) => {
                  const error = settings.errors[key];
                  const attributes =
                     ' id="resident-' +
                     key +
                     '" name="' +
                     key +
                     '"' +
                     (field.required ? " required" : "") +
                     (error
                        ? ' aria-invalid="true" aria-describedby="resident-error-' +
                          key +
                          '"'
                        : "");
                  let control;
                  if (key === "unidadeId" || key === "tipo") {
                     const options =
                        key === "unidadeId"
                           ? units.map((unit) => [unit.id, unitLabel(unit)])
                           : Object.entries(settings.types);
                     control =
                        "<select" +
                        attributes +
                        '><option value="">Selecione</option>' +
                        options
                           .map(
                              ([value, label]) =>
                                 '<option value="' +
                                 esc(value) +
                                 '"' +
                                 (draft[key] === value ? " selected" : "") +
                                 ">" +
                                 esc(label) +
                                 "</option>",
                           )
                           .join("") +
                        "</select>";
                  } else {
                     const type =
                        key === "email"
                           ? "email"
                           : key === "whatsapp"
                             ? "tel"
                             : "text";
                     control =
                        '<input type="' +
                        type +
                        '"' +
                        attributes +
                        ' maxlength="' +
                        field.max +
                        '" value="' +
                        esc(draft[key]) +
                        '">';
                  }
                  return (
                     '<div class="p-field"><label for="resident-' +
                     key +
                     '">' +
                     field.label +
                     (field.required
                        ? ' <span aria-hidden="true">*</span>'
                        : " <small>(opcional)</small>") +
                     "</label>" +
                     control +
                     (error
                        ? '<p class="p-field-error" id="resident-error-' +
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
               '<button class="back" data-resident-back>← Voltar para Moradores</button><form class="card p-condo-form" data-resident-form novalidate><h3>' +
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
                  "</th><td>" +
                  esc(unitLabel(settings.unitFor(resident.id))) +
                  "</td><td>" +
                  esc(settings.types[resident.tipo]) +
                  "</td><td>" +
                  esc(
                     settings.formatWhatsapp(resident.whatsapp) ||
                        "Não informado",
                  ) +
                  "</td><td>" +
                  esc(resident.email || "Não informado") +
                  '</td><td><button class="btn btn-ghost p-edit-data" data-resident-edit="' +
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
            '<div class="p-field"><label for="resident-tower">Torre</label><select id="resident-tower" data-resident-tower><option value="">Todas as torres</option>' +
            D.unitSettings.towers
               .map(
                  (tower) =>
                     '<option value="' +
                     tower +
                     '"' +
                     (P.residentTower === tower ? " selected" : "") +
                     ">Torre " +
                     tower +
                     "</option>",
               )
               .join("") +
            "</select></div></div>" +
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

      function panelCondo(P) {
         const key = P.page || "geral";
         const page = CONDO_PAGES[key] || CONDO_PAGES.geral;
         let content;
         if (key === "unidades") {
            content = panelUnits(P);
         } else if (key === "moradores") {
            content = panelResidents(P);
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
                  P.page === "moradores"
                     ? D.residentSettings.draft
                        ? "Preencha os dados do morador e salve ou escolha <b>Cancelar</b>. O retorno no topo leva à listagem de <b>Moradores</b>."
                        : "Busque um morador, filtre por torre ou escolha <b>Cadastrar morador</b>. Use <b>Editar</b> para atualizar os dados e o vínculo com a unidade."
                     : P.page === "unidades"
                       ? D.unitSettings.draft
                          ? "Preencha a unidade e salve ou escolha <b>Cancelar</b>. O botão de voltar retorna à listagem de <b>Unidades</b>."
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
