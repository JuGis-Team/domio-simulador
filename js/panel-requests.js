/* Dômio · lista e detalhe das solicitações do painel. */
(function () {
   const D = window.Domio;

   /**
    * Cria as visualizações usando o estado atual recebido a cada renderização.
    * Ao exibir a tela do síndico, consome os destaques de novidades já apresentados.
    */
   D.createPanelRequests = function ({ esc, cap, liveCase }) {
      const STATUS = {
         novo: "Aguardando síndico",
         atribuido: "Encaminhada",
         andamento: "Em andamento",
         aguardando: "Concluída",
         fechado: "Encerrada",
         reaberto: "Reaberta",
      };
      const pills = (S, c) =>
         '<span class="pill ' +
         c.status +
         '">' +
         STATUS[c.status] +
         "</span>" +
         (D.isLate(S, c) ? ' <span class="pill late">Atrasada</span>' : "");
      const inMonth = (S, t) =>
         t != null &&
         new Date(t).getUTCMonth() === new Date(S.clock).getUTCMonth() &&
         new Date(t).getUTCFullYear() === new Date(S.clock).getUTCFullYear();
      const FILTERS = {
         abertos: { label: "Abertas", f: (c) => D.isOpen(c) },
         andamento: {
            label: "Em andamento",
            f: (c) => ["atribuido", "andamento", "reaberto"].includes(c.status),
         },
         atrasados: { label: "Atrasadas", f: (c, S) => D.isLate(S, c) },
         concluidos: {
            label: "Concluídas",
            f: (c) => ["aguardando", "fechado"].includes(c.status),
         },
         todos: { label: "Todas", f: () => true },
      };
      function list(S, ui) {
         const P = ui.panel;
         const cnt = (f) => S.cases.filter(f).length;
         const late = cnt((c) => D.isLate(S, c));
         const kpis = [
            ["Em andamento", cnt(FILTERS.andamento.f), ""],
            ["Aguardando síndico", cnt((c) => c.status === "novo"), ""],
            ["Atrasadas", late, late ? "alert" : ""],
            [
               "Concluídas em " +
                  new Intl.DateTimeFormat("pt-BR", {
                     month: "long",
                     timeZone: "UTC",
                  }).format(new Date(S.clock)),
               cnt(
                  (c) =>
                     ["aguardando", "fechado"].includes(c.status) &&
                     inMonth(S, c.doneAt),
               ),
               "",
            ],
         ];
         let rows = S.cases.filter((c) => FILTERS[P.filter].f(c, S));
         if (P.filter === "concluidos") {
            rows = rows.slice().sort((a, b) => b.doneAt - a.doneAt);
         }
         let h =
            '<div class="p-h"><h2>Solicitações</h2><span>atualiza sozinho, conforme as mensagens chegam</span><span class="p-fict">dados fictícios</span></div>' +
            '<div class="kpis">' +
            kpis
               .map(
                  ([l, v, c]) =>
                     '<div class="kpi ' +
                     c +
                     '"><b>' +
                     v +
                     "</b><span>" +
                     l +
                     "</span></div>",
               )
               .join("") +
            "</div>" +
            '<div class="filters">' +
            Object.keys(FILTERS)
               .map(
                  (k) =>
                     '<button data-filter="' +
                     k +
                     '" class="' +
                     (P.filter === k ? "on" : "") +
                     '">' +
                     FILTERS[k].label +
                     "</button>",
               )
               .join("") +
            "</div>" +
            '<div class="table"><div class="row head"><span>Solicitação</span><span class="r-hide">Responsável</span><span>Status</span></div>';
         if (!rows.length) {
            h += '<div class="empty">Nenhuma solicitação neste filtro.</div>';
         }
         const live = liveCase(S);
         rows.forEach((c) => {
            const lt = D.isLate(S, c);
            h +=
               '<button class="row' +
               (ui.freshCases.has(c.num) ? " fresh" : "") +
               (live && live.num === c.num ? " live" : "") +
               '" data-case="' +
               c.num +
               '">' +
               '<span class="r-title"><span class="r-num">#' +
               c.num +
               "</span><b>" +
               esc(D.shortDesc(c)) +
               "</b><small>" +
               D.CATS[c.cat] +
               " · apto " +
               c.apto +
               " · aberta " +
               D.fmtFull(c.createdAt) +
               "</small></span>" +
               '<span class="r-cell r-hide">' +
               (c.resp
                  ? cap(D.STAFF[c.resp].area) +
                    "<small>" +
                    D.STAFF[c.resp].Nome +
                    "</small>"
                  : "<small>a definir</small>") +
               "</span>" +
               '<span class="r-cell">' +
               pills(S, c) +
               (c.prazo && D.isOpen(c)
                  ? '<small style="' +
                    (lt ? "color:var(--red)" : "") +
                    '">previsão ' +
                    D.fmtDay(c.prazo) +
                    "</small>"
                  : c.doneAt
                    ? "<small>em " + D.fmtDay(c.doneAt) + "</small>"
                    : "") +
               "</span>" +
               "</button>";
         });
         h += "</div>";
         if (ui.tab === "ricardo") {
            ui.freshCases.clear();
         }
         return h;
      }

      function detail(S, ui) {
         const P = ui.panel;
         const c = D.findCase(S, P.num);
         const isF = c.owner === "fernanda";
         const aguardam = 1 + c.watchers.length;
         const staff = c.resp ? D.STAFF[c.resp] : null;
         let h =
            '<button class="back" data-back>← Solicitações</button>' +
            '<div class="case-head"><h2><span>#' +
            c.num +
            "</span> " +
            esc(D.shortDesc(c)) +
            "</h2><div>" +
            pills(S, c) +
            "</div></div>" +
            '<div class="case-grid"><div>' +
            '<div class="card"><h3>Solicitação</h3><dl class="facts">' +
            fact("Categoria", D.CATS[c.cat]) +
            (c.onde ? fact("Onde", esc(c.onde)) : "") +
            fact("Unidade", "Apto " + c.apto) +
            fact("Aberta em", D.fmtFull(c.createdAt)) +
            fact("Responsável", staff ? staff.label : "a definir") +
            fact(
               "Previsão",
               c.prazo ? D.fmtDay(c.prazo) : "quando alguém assumir",
            ) +
            fact("Canal", "WhatsApp") +
            fact(
               "Aguardando aviso",
               aguardam + (aguardam > 1 ? " moradores" : " morador"),
            ) +
            "</dl>" +
            (c.desc ? '<p class="desc">“' + esc(c.desc) + "”</p>" : "") +
            (c.doneNote
               ? '<p class="desc">Observação do executor: “' +
                 esc(c.doneNote) +
                 "”</p>"
               : "") +
            (c.photo || c.donePhoto
               ? '<div class="thumbs">' +
                 (c.photos || (c.photo ? [c.photo] : []))
                    .map(
                       (p) =>
                          '<figure><img src="' +
                          D.PHOTOS[p].src +
                          '" alt="">Foto do morador</figure>',
                    )
                    .join("") +
                 (c.donePhotos || (c.donePhoto ? [c.donePhoto] : []))
                    .map(
                       (p) =>
                          '<figure><img src="' +
                          D.PHOTOS[p].src +
                          '" alt="">Foto do serviço</figure>',
                    )
                    .join("") +
                 '</div><span class="p-ann">Imagens ilustrativas</span>'
               : "") +
            '</div></div><div><div class="card">';
         if (c.status === "novo") {
            h +=
               '<div class="assign"><h3>Quem vai cuidar?</h3><p class="muted-s">“Outro assunto” não tem responsável automático.</p><div class="opts">' +
               Object.keys(D.STAFF)
                  .map(
                     (k) =>
                        '<button class="opt' +
                        (P.resp === k ? " on" : "") +
                        '" data-resp="' +
                        k +
                        '"><b>' +
                        cap(D.STAFF[k].area) +
                        "</b>" +
                        D.STAFF[k].Nome +
                        "</button>",
                  )
                  .join("") +
               '</div><button class="btn btn-primary" data-assign>Encaminhar</button></div>';
         } else {
            const quem = isF ? "a moradora" : "o morador";
            let box;
            if (c.status === "reaberto") {
               box = [
                  "warn",
                  "Reaberta: " +
                     quem +
                     " disse que ainda não foi resolvido. A " +
                     staff.area +
                     " foi avisada.",
               ];
            } else if (D.isLate(S, c)) {
               box = [
                  "warn",
                  "Previsão vencida em " +
                     D.fmtDay(c.prazo) +
                     ". O " +
                     staff.nome +
                     " ainda não concluiu e já recebeu lembrete.",
               ];
            } else if (
               c.status === "atribuido" &&
               c.timeline.some((e) => e.kind === "lembrete")
            ) {
               box = [
                  "warn",
                  "O " +
                     staff.nome +
                     " ainda não assumiu nem deu previsão. Já recebeu lembrete; você foi alertado depois de 24 h.",
               ];
            } else if (c.status === "atribuido") {
               box = [
                  "info",
                  "Encaminhada à " +
                     staff.area +
                     " pela categoria. Aguardando o " +
                     staff.nome +
                     " assumir e dizer a previsão.",
               ];
            } else if (c.status === "andamento" && c.waiting) {
               box = [
                  "info",
                  "O " +
                     staff.nome +
                     " mandou uma dúvida para a moradora e aguarda a resposta.",
               ];
            } else if (c.status === "andamento") {
               box = [
                  "info",
                  "O " +
                     staff.nome +
                     " está cuidando. Previsão: " +
                     D.fmtDayLong(c.prazo) +
                     ".",
               ];
            } else if (c.status === "aguardando") {
               box = [
                  "ok",
                  "Concluída pela " +
                     staff.area +
                     ". Aguardando " +
                     quem +
                     " confirmar.",
               ];
            } else {
               box = [
                  "ok",
                  c.timeline.some((e) => e.kind === "confirmado")
                     ? "Encerrada: " + quem + " confirmou que foi resolvido."
                     : "Encerrada.",
               ];
            }
            h +=
               '<h3>Situação</h3><div class="state-box ' +
               box[0] +
               '">' +
               box[1] +
               "</div>";
         }
         h += '</div><div class="card"><h3>Linha do tempo</h3><ul class="tl">';
         const from = ui.freshTl[c.num];
         c.timeline.forEach((e, i) => {
            h +=
               '<li class="k-' +
               e.kind +
               (from != null && i >= from ? " fresh" : "") +
               '"><time>' +
               D.fmtFull(e.t) +
               "</time>" +
               (e.channel ? '<span class="wa">WhatsApp</span> · ' : "") +
               esc(e.label) +
               (e.photo
                  ? '<img src="' + D.PHOTOS[e.photo].src + '" alt="">'
                  : "") +
               "</li>";
         });
         h += "</ul></div></div></div>";
         if (ui.tab === "ricardo") {
            delete ui.freshTl[c.num];
         }
         return h;
      }
      const fact = (k, v) => "<div><dt>" + k + "</dt><dd>" + v + "</dd></div>";

      return {
         list,
         detail,
         hasFilter: (filter) => Object.hasOwn(FILTERS, filter),
      };
   };
})();
