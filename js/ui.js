/* Dômio · simulador · interface guiada por etapas */
(function () {
   const D = window.Domio;
   const $ = (sel, el) => (el || document).querySelector(sel);
   const $$ = (sel, el) => Array.from((el || document).querySelectorAll(sel));
   const clone = (o) => JSON.parse(JSON.stringify(o));

   /* ---------- ícones ---------- */
   const I = {
      back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
      verified:
         '<svg viewBox="0 0 24 24"><path fill="#00A884" d="M12 1.5l2.4 1.8 3-.2 1 2.8 2.6 1.6-.7 2.9 1.2 2.7-2.2 2 .1 3-2.9.8-1.5 2.6-2.9-.8-2.6 1.4-2.1-2.1-3-.3-.6-2.9L1.5 13l1.2-2.8-.8-2.8 2.6-1.5.8-2.9 3 .1z"/><path d="M7.5 12.3l3 3 6-6.2" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="6" width="12" height="12" rx="2.5"/><path d="M15 10.5l6-3.5v10l-6-3.5z"/></svg>',
      phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6.6 3.5l3 .4 1.2 4-2 1.6a12 12 0 0 0 5.7 5.7l1.6-2 4 1.2.4 3c0 1.2-1 2.1-2.2 2.1C10.4 19.5 4.5 13.6 4.5 5.7c0-1.2.9-2.2 2.1-2.2z"/></svg>',
      smile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"/><circle cx="9" cy="10" r=".6" fill="currentColor"/><circle cx="15" cy="10" r=".6" fill="currentColor"/></svg>',
      clip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11.5l-8.2 8.2a5 5 0 0 1-7.1-7.1l8.6-8.6a3.4 3.4 0 0 1 4.8 4.8l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4l7.8-7.8"/></svg>',
      camera:
         '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
      send: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3.4 20.4l17.5-7.5a1 1 0 0 0 0-1.8L3.4 3.6a.9.9 0 0 0-1.3 1l1.7 6.4 9.2 1-9.2 1-1.7 6.4a.9.9 0 0 0 1.3 1z"/></svg>',
      play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
      mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
      list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r=".8" fill="currentColor"/><circle cx="4" cy="12" r=".8" fill="currentColor"/><circle cx="4" cy="18" r=".8" fill="currentColor"/></svg>',
      reply: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 8L5 12.5 10 17"/><path d="M5 12.5h9a5 5 0 0 1 5 5V19"/></svg>',
      close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
      ticks: '<svg viewBox="0 0 16 11" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M1 5.8l2.8 2.8L9.6 2.4M6.2 8.6l.5.5L14.6 1.6"/></svg>',
      inbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 13l2.5-8h13L21 13v6H3z"/><path d="M3 13h5l1.5 2.5h5L16 13h5"/></svg>',
      box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9"/></svg>',
      ext: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
      lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
      chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
   };

   /* ---------- estado ---------- */
   let S; // estado da simulação
   let ui; // estado da interface
   let snaps; // estado no início de cada etapa (para voltar no tempo)
   let pendingCondoNavigation = null;
   let panelNotice = null;
   let panelNoticeTimer = null;
   let panelNoticeSequence = 0;
   const PANEL_NOTICE_DURATION = 3000;
   const PANEL_NOTICE_FADE = 180;
   let panelLogoutTimer = null;
   const PANEL_LOGOUT_DELAY = 700;
   let panelSignedIn = true; // acesso local, independente das etapas da conversa
   const PERSONA_DELAY = 4000;
   let transitionTimer = null;
   let transitionStartedAt = null;

   function markAllRendered() {
      ui.rendered = {};
      ["fernanda", "joao", "marcos"].forEach(
         (w) => (ui.rendered[w] = new Set(S.chats[w].map((m) => m.id))),
      );
      ui.seen = {
         fernanda: S.chats.fernanda.length,
         joao: S.chats.joao.length,
         marcos: S.chats.marcos.length,
         ricardo: panelSig(),
      };
      $$(".wa-body").forEach((b) => (b.dataset.sig = ""));
   }
   function boot() {
      cancelTransition();
      clearPanelNotice();
      if (panelLogoutTimer !== null) {
         clearTimeout(panelLogoutTimer);
         panelLogoutTimer = null;
      }
      panelLogin.reset();
      D.condoSettings.reset();
      D.unitSettings.reset();
      D.residentSettings.reset();
      D.staffSettings.reset();
      pendingCondoNavigation = null;
      S = D.initialState();
      panelSignedIn = true;
      ui = {
         tab: "fernanda",
         step: 1,
         sheet: {},
         panel: { view: "list", filter: "abertos", num: null, resp: "joao" },
         freshCases: new Set(),
         freshTl: {},
         toasts: [],
         handoff: null,
         transition: null,
      };
      markAllRendered();
      snaps = { 1: clone(S) };
   }

   /* ---------- etapas ---------- */
   const liveCase = (s) =>
      s.cases.find((c) => c.live && c.owner === "fernanda");
   function stepOf(s) {
      const c = liveCase(s);
      if (!c) return 1;
      switch (c.status) {
         case "novo":
         case "atribuido":
         case "reaberto":
            return 2;
         case "andamento":
            return s.flow && s.flow.waited === c.num ? 4 : 3;
         case "aguardando":
            return 5;
         default:
            return 6;
      }
   }
   function staffOf(s) {
      const c = liveCase(s);
      return (c && c.resp) || "joao";
   }
   function actorOf(step, s) {
      const c = liveCase(s);
      if (step === 2 && c && c.status === "novo") return "ricardo";
      return {
         1: "fernanda",
         2: staffOf(s),
         3: "fernanda",
         4: staffOf(s),
         5: "fernanda",
         6: "ricardo",
      }[step];
   }
   const WHO = {
      // sempre pelo cargo, nunca pelo nome da pessoa
      fernanda: { name: "Moradora", role: "WhatsApp", art: "a", short: "MO" },
      joao: { name: "Zelador", role: "WhatsApp", art: "o", short: "ZE" },
      marcos: { name: "Porteiro", role: "WhatsApp", art: "o", short: "PO" },
      ricardo: { name: "Síndico", role: "painel web", art: "o", short: "SI" },
   };

   function stepInfo(n, s) {
      const st = D.STAFF[staffOf(s)];
      const N = st.nome,
         NN = st.Nome,
         A = st.area;
      const c = liveCase(s);
      const info = {
         1: {
            short: "Moradora pede",
            title: "A moradora abre a solicitação pelo WhatsApp",
            why: "Sem app e sem cadastro: ela fala do jeito dela, a IA organiza e ela confirma.",
            todo: "Mande “Oi”, toque em <b>Nova solicitação</b>, conte o problema e confirme.",
            sees: {
               fernanda:
                  "Conversa com o Dômio, confere o resumo e recebe o número da solicitação.",
               staff: "Ainda nada. A tarefa chega no instante em que a solicitação é aberta.",
               ricardo:
                  "A fila do condomínio, com as solicitações que já estão em andamento.",
            },
         },
         2: {
            short: NN + " assume",
            title: "O " + N + " recebe a tarefa e diz quando resolve",
            why:
               "Vai direto para a " +
               A +
               ", sem passar pelo síndico. Um toque assume e já dá a previsão.",
            todo: "Toque em <b>Amanhã</b> no WhatsApp do " + N + ".",
            sees: {
               fernanda:
                  "O número da solicitação e a imagem de status: encaminhada à " +
                  A +
                  ".",
               staff: "A tarefa com local, descrição, foto e apartamento.",
               ricardo:
                  "A solicitação nova na fila, já encaminhada à " +
                  A +
                  ". Ele não precisou repassar nada.",
            },
         },
         3: {
            short: "Moradora é avisada",
            title: "A moradora fica sabendo quem cuida e quando",
            why: "O retorno chega sozinho. Ela não precisa cobrar ninguém.",
            todo: "Veja o aviso que chegou para ela (<b>Ver detalhes</b> abre a página de status). Depois avance o tempo.",
            action: { id: "next_day", label: "Avançar para o dia seguinte" },
            sees: {
               fernanda:
                  "Quem assumiu e a previsão, com a imagem de status e o link Ver detalhes.",
               staff: "A confirmação do prazo. Se terminar antes, pode avisar por mensagem ou áudio.",
               ricardo:
                  "A solicitação em andamento, com responsável e previsão.",
            },
         },
         4: {
            short: NN + " conclui",
            title: "O " + N + " conclui com um toque",
            why: "Um toque conclui. Foto e observação são opcionais, e o Dômio confirma antes de fechar.",
            todo:
               "Toque em <b>Concluído</b> no WhatsApp do " +
               N +
               ". O registro de foto, texto ou áudio é opcional.",
            sees: {
               fernanda:
                  "Nenhuma mensagem nova. Ela não precisou perguntar nada.",
               staff: "A tarefa com o botão Concluído.",
               ricardo: "A solicitação em andamento, dentro da previsão.",
            },
         },
         5: {
            short: "Moradora confirma",
            title: "A moradora recebe o aviso e confirma",
            why: "O aviso chega na hora, e a confirmação dela encerra a solicitação.",
            todo: "Toque em <b>Sim, resolvido</b>.",
            sees: {
               fernanda:
                  "O aviso de conclusão" +
                  (c && c.donePhoto ? ", com a foto do serviço." : "."),
               staff: "A confirmação de que a moradora foi avisada.",
               ricardo:
                  "A solicitação concluída, aguardando a confirmação da moradora.",
            },
         },
         6: {
            short: "Síndico vê tudo",
            title: "O síndico tem o histórico completo",
            why: "Cada passo ficou registrado. É o que ele leva para a assembleia.",
            todo: "Veja a linha do tempo no painel. A solicitação foi encerrada.",
            action: { id: "restart", label: "Recomeçar a simulação" },
            sees: {
               fernanda: "A confirmação de que a solicitação foi encerrada.",
               staff: "Nada pendente dessa tarefa.",
               ricardo:
                  "A solicitação encerrada, com a linha do tempo completa.",
            },
         },
      }[n];
      if (n === 2 && c && c.status === "novo") {
         info.title = "O síndico decide quem cuida";
         info.why =
            "Outro assunto não tem responsável automático: só aqui o síndico encaminha.";
         info.todo = "No painel, abra a #" + c.num + " e escolha quem cuida.";
      }
      if (n === 3 && s.bot[staffOf(s)].pending?.early) {
         info.action = null;
      }
      return info;
   }

   /* ---------- ação ---------- */
   function snapshot() {
      const st = {};
      S.cases.forEach(
         (c) => (st[c.num] = { status: c.status, tl: c.timeline.length }),
      );
      return st;
   }

   function dispatch(action) {
      if (action.type === "user_choice") {
         const message = S.chats[action.who]?.find(
            (m) => m.id === action.msgId,
         );
         if (!D.canChoose(S, action.who, message, action.value)) {
            return;
         }
      }
      if (action.type === "user_text" && !String(action.text || "").trim()) {
         return;
      }
      cancelTransition();
      // agir a partir de uma etapa anterior apaga o futuro que já tinha acontecido
      Object.keys(snaps).forEach((k) => {
         if (Number(k) > ui.step) delete snaps[k];
      });
      const before = snapshot();
      const prevTab = ui.tab;
      S = D.reduce(S, action);
      // quem acabou de agir já viu as respostas que recebeu
      if (prevTab !== "ricardo") ui.seen[prevTab] = S.chats[prevTab].length;
      afterDispatch(before, action);
      const st = stepOf(S);
      if (st !== ui.step) {
         ui.step = st;
         snaps[st] = clone(S);
         const actor = actorOf(st, S);
         if (actor !== prevTab && action.type !== "next_day") {
            ui.handoff = null;
            renderHandoff();
            ui.transition = {
               step: st,
               actor,
               remaining: PERSONA_DELAY,
               paused: false,
            };
         } else {
            handoff(st);
         }
      }
      render();
      startTransitionClock();
   }

   function afterDispatch(before) {
      S.cases.forEach((c) => {
         const b = before[c.num];
         if (!b) {
            ui.freshCases.add(c.num);
            ui.freshTl[c.num] = 0;
            toast(
               "<b>Nova solicitação #" +
                  c.num +
                  "</b><br>" +
                  D.CATS[c.cat] +
                  " · apto " +
                  c.apto +
                  (c.resp ? "<br>encaminhada à " + D.STAFF[c.resp].area : ""),
               c.num,
            );
            return;
         }
         if (c.timeline.length > b.tl) ui.freshTl[c.num] = b.tl;
         if (b.status !== c.status) {
            const st = c.resp ? D.STAFF[c.resp] : null;
            if (c.status === "andamento")
               toast(
                  "<b>#" +
                     c.num +
                     " em andamento</b><br>" +
                     st.Nome +
                     " assumiu · previsão " +
                     D.fmtDay(c.prazo),
                  c.num,
               );
            if (c.status === "aguardando")
               toast(
                  "<b>#" +
                     c.num +
                     " concluída</b><br>pela " +
                     st.area +
                     ", aguardando confirmação",
                  c.num,
               );
            if (c.status === "fechado")
               toast(
                  "<b>#" + c.num + " encerrada</b><br>confirmada pelo WhatsApp",
                  c.num,
               );
         }
      });
   }

   function stopTransitionClock() {
      if (transitionTimer !== null) {
         clearTimeout(transitionTimer);
         transitionTimer = null;
      }
      if (ui?.transition && transitionStartedAt !== null) {
         ui.transition.remaining = Math.max(
            0,
            ui.transition.remaining - (performance.now() - transitionStartedAt),
         );
      }
      transitionStartedAt = null;
   }

   function cancelTransition() {
      stopTransitionClock();
      if (ui) {
         ui.transition = null;
      }
   }

   function finishTransition() {
      const pending = ui.transition;
      if (!pending) {
         return;
      }
      cancelTransition();
      if (ui.step === pending.step && actorOf(ui.step, S) === pending.actor) {
         handoff(pending.step);
      }
      render();
   }

   function startTransitionClock() {
      const pending = ui.transition;
      if (
         !pending ||
         pending.paused ||
         document.hidden ||
         transitionTimer !== null
      ) {
         return;
      }
      transitionStartedAt = performance.now();
      transitionTimer = setTimeout(
         () => {
            if (ui.transition !== pending) {
               return;
            }
            stopTransitionClock();
            if (document.hidden) {
               return;
            }
            if (pending.remaining <= 0) {
               finishTransition();
            } else {
               updateTransitionCountdown();
               startTransitionClock();
            }
         },
         Math.min(1000, pending.remaining),
      );
   }

   function pauseTransition() {
      if (!ui.transition) {
         return;
      }
      stopTransitionClock();
      ui.transition.paused = true;
      renderExplain();
      renderTransitionNotice();
   }

   function onVisibilityChange() {
      if (document.hidden) {
         stopTransitionClock();
      } else {
         startTransitionClock();
      }
      updateTransitionCountdown();
   }

   function handoff(step) {
      const actor = actorOf(step, S);
      ui.tab = actor;
      if (actor === "ricardo" && step === 6) {
         const c = liveCase(S);
         ui.panel.section = "pedidos";
         ui.panel.menuOpen = false;
         ui.panel.view = "case";
         ui.panel.num = c.num;
         ui.panel.keepScroll = false;
         ui.toasts = ui.toasts.filter((t) => t.num !== c.num);
      }
      ui.handoff = {
         step,
         text:
            "Etapa " +
            step +
            " · agora é com " +
            WHO[actor].art +
            " " +
            WHO[actor].name.toLowerCase(),
         id: Date.now(),
      };
      const id = ui.handoff.id;
      setTimeout(() => {
         if (ui.handoff && ui.handoff.id === id) {
            ui.handoff = null;
            renderHandoff();
         }
      }, 2600);
   }

   function goStep(k) {
      if (!snaps[k] || (k === ui.step && !ui.transition)) {
         return;
      }
      if (panelSettings().draft) {
         return requestCondoLeave(() => goStep(k));
      }
      cancelTransition();
      S = clone(snaps[k]);
      ui.step = k;
      ui.sheet = {};
      ui.toasts = [];
      ui.panel = { view: "list", filter: "abertos", num: null, resp: "joao" };
      markAllRendered();
      handoff(k);
      render();
   }

   /* ---------- texto ---------- */
   const esc = (s) =>
      String(s).replace(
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
   const fmt = (s) =>
      esc(s)
         .replace(/\*([^*\n]+)\*/g, "<b>$1</b>")
         .replace(/(^|[\s(])_([^_\n]+)_/g, "$1<i>$2</i>")
         .replace(/\n/g, "<br>");
   const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

   function dayLabel(t) {
      const d = D.dayStart(t),
         today = D.dayStart(S.clock);
      if (d === today) return "Hoje";
      if (d === today - D.DAY) return "Ontem";
      if (today - d < 6 * D.DAY)
         return (
            D.weekday(t) +
            (["sábado", "domingo"].includes(D.weekday(t)) ? "" : "-feira")
         );
      return D.fmtDM(t) + "/" + new Date(t).getUTCFullYear();
   }

   /* ---------- celulares ---------- */
   function phoneShell(el, who) {
      el.dataset.who = who;
      el.innerHTML =
         '<div class="screen">' +
         '<div class="sbar"><span class="sb-time"></span><span class="island"></span><span class="icons"><s></s><i></i></span></div>' +
         '<div class="wa-head"><span class="wa-back">' +
         I.back +
         '</span><span class="wa-avatar" role="img" aria-label="Logo do Dômio"></span>' +
         '<div class="wa-title"><div class="wa-name">Dômio ' +
         I.verified +
         '</div><div class="wa-sub">Conta comercial</div></div>' +
         "</div>" +
         '<div class="wa-body"></div>' +
         '<form class="wa-compose" autocomplete="off"><div class="wa-input">' +
         I.smile +
         '<input type="text" placeholder="Mensagem" aria-label="Mensagem">' +
         '<button type="button" class="accept" data-accept hidden title="Usar a sugestão (Tab ou seta para a direita)" aria-label="Usar sugestão de texto (Tab ou seta para a direita)">→</button>' +
         '<button type="button" class="icon-btn" data-attach title="Anexar foto">' +
         I.clip +
         "</button>" +
         '<button type="button" class="icon-btn" data-attach title="Câmera">' +
         I.camera +
         "</button></div>" +
         '<button type="submit" class="send" aria-label="Enviar">' +
         I.mic +
         "</button></form>" +
         '<div class="sheet-host"></div>' +
         "</div>";
      const input = $("input", el);
      const send = $(".send", el);
      input.addEventListener("input", () => {
         send.innerHTML = input.value.trim() ? I.send : I.mic;
         $("[data-accept]", el).hidden = !!input.value || !el.dataset.sug;
      });
      input.addEventListener("keydown", (e) => {
         if (
            (e.key === "ArrowRight" || e.key === "Tab") &&
            !input.value &&
            el.dataset.sug
         ) {
            e.preventDefault();
            acceptSuggestion(el);
         }
      });
      $("form", el).addEventListener("submit", (e) => {
         e.preventDefault();
         const text = input.value.trim();
         // microfone (campo vazio): áudio simulado, transcrito pela IA
         if (!text) {
            if (who !== "fernanda") {
               // equipe: áudio contando o que fez, na conclusão ou na dúvida
               const B = S.bot[who];
               const tr =
                  B && B.pending
                     ? STAFF_EXAMPLES.completion
                     : B && B.askDuvida
                       ? STAFF_EXAMPLES.question
                       : D.waitingTask(S, who)
                         ? STAFF_EXAMPLES.earlyCompletion
                         : null;
               if (tr)
                  dispatch({ type: "user_audio", who, text: tr, dur: "0:07" });
               return;
            }
            const tr = AUDIO[S.bot.fernanda.step];
            if (tr)
               dispatch({
                  type: "user_audio",
                  who,
                  text: tr,
                  dur: "0:0" + Math.min(9, 3 + Math.round(tr.length / 12)),
               });
            return;
         }
         input.value = "";
         send.innerHTML = I.mic;
         el.classList.remove("filled");
         dispatch({ type: "user_text", who, text });
      });
      el.addEventListener("click", (e) => onPhoneClick(e, el, who));
   }

   const STAFF_EXAMPLES = {
      earlyCompletion:
         "Já concluí o reparo. Troquei o trecho do cano e sequei a vaga 32.",
      question: "Fui na vaga 32 e não achei o vazamento. É no teto ou no chão?",
      completion:
         "Era um cano rachado no teto da garagem. Troquei o trecho e sequei a vaga 32.",
   };

   const AUDIO = {
      idle: "Oi, tem água vazando na garagem, perto da vaga 32. Já faz uns dois dias.",
      start: "Oi, tem água vazando na garagem, perto da vaga 32. Já faz uns dois dias.",
      desc: "Oi, tem água vazando na garagem, perto da vaga 32. Já faz uns dois dias.",
      onde: "Na garagem, perto da vaga 32",
      reply: "É no teto, acima da vaga 32. A água pinga perto da parede.",
   };

   function acceptSuggestion(el) {
      const input = $("input", el);
      input.value = el.dataset.sug;
      input.dispatchEvent(new Event("input"));
      input.focus({ preventScroll: true });
      input.setSelectionRange(input.value.length, input.value.length);
      el.classList.add("filled");
   }

   function onPhoneClick(e, el, who) {
      if (e.target.closest("[data-accept]")) return acceptSuggestion(el);
      const b = e.target.closest("[data-btn]");
      if (b && !b.disabled) {
         const value = b.dataset.btn;
         const message = S.chats[who].find((m) => m.id === b.dataset.msg);
         if (!D.canChoose(S, who, message, value)) {
            return;
         }
         dispatch({
            type: "user_choice",
            who,
            msgId: b.dataset.msg,
            value,
            label: b.dataset.label,
         });
         if (value === "continuar") {
            const menu = S.chats[who].at(-1);
            return openSheet(who, { type: "list", msgId: menu.id, sel: null });
         }
         if (
            value === "fmedia" ||
            value === "fmore" ||
            value.startsWith("sphoto:") ||
            value.startsWith("cmore:")
         )
            openSheet(who, { type: "photo" });
         return;
      }
      const lk = e.target.closest("[data-link]");
      if (lk)
         return openSheet(who, { type: "page", num: Number(lk.dataset.link) });
      const l = e.target.closest("[data-list]");
      if (l && !l.disabled)
         return openSheet(who, {
            type: "list",
            msgId: l.dataset.list,
            sel: null,
         });
      if (e.target.closest("[data-attach]"))
         return openSheet(who, { type: "photo" });
      if (
         e.target.closest("[data-close]") ||
         e.target.classList.contains("sheet-wrap")
      )
         return closeSheet(who);
      const row = e.target.closest("[data-row]");
      if (row) {
         ui.sheet[who].sel = row.dataset.row;
         return renderSheet(el, who);
      }
      if (e.target.closest("[data-sheet-send]")) {
         const sh = ui.sheet[who];
         const m = S.chats[who].find((x) => x.id === sh.msgId);
         const r = m.list.rows.find((x) => x.id === sh.sel);
         delete ui.sheet[who];
         return dispatch({
            type: "user_choice",
            who,
            msgId: sh.msgId,
            value: r.id,
            label: r.label,
         });
      }
      const pic = e.target.closest("[data-photo]");
      if (pic) {
         delete ui.sheet[who];
         return dispatch({ type: "user_photo", who, photo: pic.dataset.photo });
      }
   }

   function openSheet(who, sh) {
      ui.sheet[who] = sh;
      render();
   }
   function closeSheet(who) {
      delete ui.sheet[who];
      render();
   }

   function renderSheet(el, who) {
      const host = $(".sheet-host", el);
      const sh = ui.sheet[who];
      if (!sh) return (host.innerHTML = "");
      let inner = "";
      if (sh.type === "page") {
         host.innerHTML = statusPage(D.findCase(S, sh.num));
         return;
      }
      if (sh.type === "list") {
         const m = S.chats[who].find((x) => x.id === sh.msgId);
         inner =
            '<div class="sheet-head"><button data-close aria-label="Fechar">' +
            I.close +
            "</button><b>" +
            esc(m.list.title) +
            '</b><span style="width:28px"></span></div>' +
            '<div class="sheet-list">' +
            m.list.rows
               .map(
                  (r) =>
                     '<button class="sheet-row' +
                     (sh.sel === r.id ? " sel" : "") +
                     '" data-row="' +
                     r.id +
                     '" ' +
                     (D.canChoose(S, who, m, r.id) ? "" : "disabled") +
                     "><span>" +
                     esc(r.label) +
                     (r.desc ? "<small>" + esc(r.desc) + "</small>" : "") +
                     '</span><i class="radio"></i></button>',
               )
               .join("") +
            '</div><button class="sheet-send" data-sheet-send ' +
            (sh.sel ? "" : "disabled") +
            ">Enviar</button>";
      } else {
         const set = D.PHOTO_SETS[who] || [];
         inner =
            '<div class="sheet-head"><button data-close aria-label="Fechar">' +
            I.close +
            '</button><b>Galeria</b><span style="width:28px"></span></div>' +
            '<div class="gallery">' +
            set
               .map(
                  (k, i) =>
                     '<button data-photo="' +
                     k +
                     '" class="' +
                     (i === 0 ? "rec" : "") +
                     '"><img src="' +
                     D.PHOTOS[k].src +
                     '" alt="">' +
                     esc(D.PHOTOS[k].label) +
                     (i === 0 ? " <em>sugerida</em>" : "") +
                     "</button>",
               )
               .join("") +
            '</div><p class="gallery-note">Imagens ilustrativas. O simulador não acessa a câmera nem as suas fotos.</p>';
      }
      host.innerHTML =
         '<div class="sheet-wrap"><div class="sheet"><div class="sheet-grip"></div>' +
         inner +
         "</div></div>";
   }

   function msgHtml(m, prev, isNew, cta, who) {
      let out = "";
      const newDay = !prev || D.dayStart(prev.t) !== D.dayStart(m.t);
      if (newDay)
         out += '<div class="day"><span>' + dayLabel(m.t) + "</span></div>";
      const tail = newDay || prev.dir !== m.dir;
      const cls = [
         "msg",
         m.dir,
         tail ? "tail" : "",
         tail && prev && !newDay ? "gap" : "",
         isNew ? "new" : "",
         cta ? "cta" : "",
      ].join(" ");
      const meta =
         '<span class="meta">' +
         D.fmtTime(m.t) +
         (m.dir === "out" ? I.ticks : "") +
         "</span>";
      let body = "";
      if (m.quote)
         body += '<div class="quote"><b>Dômio</b>' + esc(m.quote) + "</div>";
      if (m.audio)
         body +=
            '<div class="audio">' +
            I.play +
            '<span class="wave" aria-hidden="true">' +
            "<i></i>".repeat(26) +
            '</span><span class="dur">' +
            m.audio.dur +
            "</span></div>";
      if (m.photo)
         body +=
            '<div class="photo"><img src="' +
            D.PHOTOS[m.photo].src +
            '" alt="' +
            esc(D.PHOTOS[m.photo].label) +
            '"></div>';
      if (m.card) body += cardHtml(m.card);
      if (m.text) body += '<span class="txt">' + fmt(m.text) + "</span>";
      body += meta;
      if (m.list)
         body +=
            '<button class="list-btn" data-list="' +
            m.id +
            '" ' +
            (m.list.rows.some((r) => D.canChoose(S, who, m, r.id))
               ? ""
               : "disabled") +
            ">" +
            I.list +
            esc(m.list.button) +
            "</button>";
      if (m.link)
         body +=
            '<button class="list-btn" data-link="' +
            m.link.num +
            '">' +
            I.ext +
            esc(m.link.label) +
            "</button>";
      out +=
         '<div class="' +
         cls +
         '"><div class="bubble' +
         (m.photo && !m.text ? " only-photo" : "") +
         '">' +
         body +
         "</div>";
      if (m.buttons) {
         out +=
            '<div class="qr">' +
            m.buttons
               .map(
                  (b) =>
                     '<button data-btn="' +
                     b.id +
                     '" data-msg="' +
                     m.id +
                     '" data-label="' +
                     esc(b.label) +
                     '" ' +
                     (D.canChoose(S, who, m, b.id) ? "" : "disabled") +
                     ' class="' +
                     (m.answered === b.id ? "chosen" : "") +
                     '">' +
                     I.reply +
                     esc(b.label) +
                     "</button>",
               )
               .join("") +
            "</div>";
      }
      const tplShown =
         prev && prev.dir === "in" && prev.template && prev.t === m.t;
      if (m.dir === "in" && m.template && !tplShown)
         out +=
            '<div class="ann ann-tpl">Mensagem modelo (template aprovado): enviada fora da janela de 24 h</div>';
      if (m.card)
         out +=
            '<div class="ann ann-hip">Imagem montada pelo sistema a partir de um modelo, com os dados da solicitação (não é gerada por IA). Os mesmos dados vão no texto.</div>';
      if (m.link)
         out +=
            '<div class="ann ann-tpl">Ver detalhes abre a página de status por link, sem login.</div>';
      if (m.audio)
         out +=
            '<div class="ann ann-ia">Transcrição feita pela IA: “' +
            esc(m.audio.tr) +
            "”</div>";
      if (m.note)
         out +=
            '<div class="ann ' +
            (/\bIA\b/.test(m.note) ? "ann-ia" : "ann-hip") +
            '">' +
            esc(m.note) +
            "</div>";
      if (m.photo) out += '<div class="ann ann-img">Imagem ilustrativa</div>';
      out += "</div>";
      return out;
   }

   // imagem de status (no produto: PNG gerado no servidor com os mesmos dados, D-037)
   function cardHtml(k) {
      let dots = '<div class="sc-steps">';
      D.STAGES.forEach((l, i) => {
         dots +=
            '<span class="sc-st ' +
            (i < k.stage ? "done" : i === k.stage ? "now" : "") +
            '"><i></i><small>' +
            l +
            "</small></span>";
      });
      dots += "</div>";
      return (
         '<div class="scard"><div class="sc-top"><span class="sc-kicker">Dômio · ' +
         esc(D.CONDO.nome.replace("Residencial ", "")) +
         "</span>" +
         '<b class="sc-title">' +
         esc(k.title) +
         "</b>" +
         dots +
         "</div>" +
         '<dl class="sc-rows">' +
         k.rows
            .map(
               ([a, b]) =>
                  "<div><dt>" + esc(a) + "</dt><dd>" + esc(b) + "</dd></div>",
            )
            .join("") +
         "</dl>" +
         '<span class="sc-num">Solicitação #' +
         k.num +
         "</span></div>"
      );
   }

   // página de status por link, sem login (D-038)
   const PAGE_EV = {
      aberto: "Solicitação aberta",
      atribuido: "Encaminhada",
      assumido: "Assumida",
      lembrete: "Lembrete ao responsável",
      concluido: "Concluída",
      confirmado: "Confirmada por você",
      reaberto: "Reaberta",
   };
   function stageOf(c) {
      return {
         novo: 0,
         atribuido: 1,
         reaberto: 1,
         andamento: 2,
         aguardando: 3,
         fechado: 3,
      }[c.status];
   }
   function statusPage(c) {
      const staff = c.resp ? D.STAFF[c.resp] : null;
      const st = stageOf(c);
      let steps = '<div class="sp-steps">';
      D.STAGES.forEach(
         (l, i) =>
            (steps +=
               '<span class="sc-st ' +
               (i < st ? "done" : i === st ? "now" : "") +
               '"><i></i><small>' +
               l +
               "</small></span>"),
      );
      steps += "</div>";
      const ev = c.timeline
         .filter((e) => PAGE_EV[e.kind])
         .slice()
         .reverse();
      const label = (e) => {
         if (e.kind === "atribuido")
            return "Encaminhada " + (staff ? "à " + staff.area : "ao síndico");
         if (e.kind === "assumido")
            return (
               (staff ? staff.Nome + " assumiu" : "Assumida") +
               " · previsão " +
               D.fmtDay(c.prazo)
            );
         if (e.kind === "concluido")
            return "Concluída" + (staff ? " pelo " + staff.nome : "");
         return PAGE_EV[e.kind];
      };
      const prazo = c.prazo ? D.fmtDayLong(c.prazo) : "quando alguém assumir";
      return (
         '<div class="spage"><div class="sp-bar"><button data-close aria-label="Fechar">' +
         I.close +
         "</button>" +
         '<span class="sp-url">' +
         I.lock +
         "domio.app/s/" +
         D.statusToken(c.num) +
         "</span></div>" +
         '<div class="sp-body">' +
         '<div class="sp-brand"><img class="logo-img" src="img/logo.svg" alt="Dômio" width="76" height="26"><small>' +
         esc(D.CONDO.nome) +
         "</small></div>" +
         '<p class="sp-kicker">Solicitação #' +
         c.num +
         "</p><h3>" +
         esc(D.shortDesc(c)) +
         "</h3>" +
         '<p class="sp-sub">' +
         D.CATS[c.cat] +
         (c.onde ? " · " + esc(c.onde) : "") +
         " · aberta " +
         D.fmtFull(c.createdAt) +
         "</p>" +
         steps +
         '<div class="sp-card"><dl class="sc-rows">' +
         "<div><dt>Com quem está</dt><dd>" +
         (staff ? staff.Nome : "Síndico") +
         "</dd></div>" +
         "<div><dt>Previsão</dt><dd>" +
         prazo +
         "</dd></div></dl></div>" +
         '<div class="sp-card"><b class="sp-h">Histórico</b><ul class="sp-tl">' +
         ev
            .map(
               (e) =>
                  '<li class="k-' +
                  e.kind +
                  '"><span>' +
                  esc(label(e)) +
                  "</span><time>" +
                  D.fmtFull(e.t) +
                  "</time></li>",
            )
            .join("") +
         "</ul></div>" +
         '<p class="sp-foot">' +
         I.lock +
         "Link privado, sem login. Expira 30 dias depois do encerramento. Não mostra nome completo nem telefone.</p>" +
         '<div class="ann ann-hip">Página fictícia. O endereço usa um código aleatório, nunca o número da solicitação, para ninguém adivinhar a de um vizinho.</div>' +
         "</div></div>"
      );
   }

   // texto sugerido quando a próxima ação é escrever
   function suggestionFor(who) {
      if (who !== "fernanda") {
         const staff = S.bot[who];
         if (staff?.askDuvida) {
            return STAFF_EXAMPLES.question;
         }
         if (["note", "more"].includes(staff?.pending?.step)) {
            return STAFF_EXAMPLES.completion;
         }
         return staff?.askPrazo ? "5 dias" : null;
      }
      const st = S.bot.fernanda.step;
      if (st === "reply") {
         return AUDIO.reply;
      }
      if (st === "onde") {
         return AUDIO.onde;
      }
      if (st === "desc") return "Vazamento na garagem, perto da vaga 32";
      if (actorOf(ui.step, S) !== "fernanda") return null;
      if (ui.step === 1 && st === "idle") return "Oi";
      return null;
   }

   // passos da etapa 1 (são várias mensagens) e dica do que fazer em cada momento
   const STEP1 = [
      "Mandar “Oi”",
      "Tocar em Nova solicitação",
      "Contar o problema e onde (texto ou áudio)",
      "Mandar foto (opcional)",
      "Conferir o que a IA entendeu e abrir",
   ];
   function step1Index() {
      return (
         {
            idle: 0,
            start: 1,
            desc: 2,
            cat: 2,
            onde: 2,
            dup: 2,
            media_q: 3,
            media_wait: 3,
            media_more: 3,
            confirm: 4,
            fix: 4,
         }[S.bot.fernanda.step] || 0
      );
   }
   function todoNow(inf) {
      const panelInfo =
         ui.tab === "ricardo"
            ? panelSignedIn
               ? panelNavigation.info(true, ui.panel)
               : panelLogin.info()
            : null;
      if (panelInfo) {
         return panelInfo.todo;
      }
      const staffKey = staffOf(S);
      const N = D.STAFF[staffKey].nome;
      const early = S.bot[staffKey].pending;
      if (ui.tab === staffKey && early?.early) {
         return early.step === "confirm"
            ? "Confira a conclusão antecipada da tarefa <b>#" +
                 early.num +
                 "</b>. Toque em <b>Concluir agora</b>, <b>Adicionar mais</b> ou <b>Cancelar conclusão</b>."
            : "Adicione uma foto, uma observação ou um áudio para a conclusão antecipada da tarefa <b>#" +
                 early.num +
                 "</b>.";
      }
      if (ui.tab === staffKey && D.waitingTask(S, staffKey)) {
         return "Prazo informado. Use <b>Avançar para o dia seguinte</b> para acompanhar a tarefa no dia seguinte. Se já concluiu hoje, avise por texto ou toque no <b>microfone</b> para enviar um áudio simulado.";
      }
      if (ui.tab === "fernanda") {
         const step = S.bot.fernanda.step;
         if (step === "after_query") {
            const canContinue = S.chats.fernanda.some((m) =>
               D.canChoose(S, "fernanda", m, "continuar"),
            );
            if (canContinue) {
               return "Toque em <b>Continuar conversa</b> para abrir o menu, ou em <b>Encerrar conversa</b> logo abaixo para finalizar.";
            }
            const canViewCases = S.chats.fernanda.some((m) =>
               D.canChoose(S, "fernanda", m, "minhas"),
            );
            if (canViewCases) {
               return "Toque em <b>Continuar conversa</b> para escolher <b>Nova solicitação</b>, <b>Minhas solicitações</b>, <b>Outros serviços</b> ou <b>Encerrar conversa</b>.";
            }
            return "Escolha <b>Nova solicitação</b>, <b>Outros serviços</b> ou <b>Encerrar conversa</b>. Você também pode descrever um novo problema.";
         }
         if (step === "closed") {
            return "Conversa encerrada. Suas solicitações e acompanhamentos continuam ativos. Envie uma nova mensagem quando precisar.";
         }
         if (step === "outros") {
            return "Toque em <b>Ver serviços</b> e escolha o serviço que deseja consultar.";
         }
         if (step === "desc" && ui.step !== 1) {
            return "Conte o novo problema e onde acontece. Use <kbd>Tab</kbd> ou <kbd>→</kbd> para preencher a sugestão, ou envie um áudio.";
         }
      }
      if (ui.tab === "fernanda" && S.bot.fernanda.step === "reply") {
         return "Responda à dúvida por texto ou áudio. Use <kbd>Tab</kbd> ou <kbd>→</kbd> para preencher o exemplo e envie, ou toque no <b>microfone</b> com o campo vazio para enviar um áudio simulado.";
      }
      if (ui.tab === staffKey && S.bot[staffKey].askDuvida) {
         return "Escreva a dúvida ou grave um áudio para enviar à moradora. Use <kbd>Tab</kbd> ou <kbd>→</kbd> para preencher o exemplo de texto. Se tocou sem querer, escolha <b>Voltar à tarefa</b>.";
      }
      if (ui.step === 1) {
         const st = S.bot.fernanda.step;
         const t = {
            idle: "Use <kbd>Tab</kbd> ou <kbd>→</kbd> para preencher a sugestão e envie.",
            start: "Toque em <b>Nova solicitação</b>.",
            cat: "A IA ficou em dúvida. Toque em <b>Ver opções</b> e escolha a categoria.",
            onde: "Escreva onde é. Use <kbd>Tab</kbd> ou <kbd>→</kbd> para preencher o exemplo, ou toque no microfone.",
            dup: "Diga se é a mesma solicitação ou outro problema.",
            desc: "Use <kbd>Tab</kbd> ou <kbd>→</kbd> para preencher a sugestão e envie, ou toque no <b>microfone</b> para mandar áudio.",
            media_q:
               "Toque em <b>Enviar foto ou vídeo</b> (ou <b>Não precisa</b>).",
            media_wait: "Escolha a foto <b>sugerida</b>.",
            media_more: "Toque em <b>Não, é só isso</b>.",
            confirm:
               "Confira o que a IA entendeu e toque em <b>Abrir solicitação</b>.",
            fix: "Escolha o que corrigir.",
            help: "Toque em <b>Voltar ao início</b>.",
            support: "Mande uma mensagem e depois um “oi” para voltar ao menu.",
         }[st];
         const idx = step1Index();
         const list =
            '<ol class="substeps">' +
            STEP1.map(
               (l, i) =>
                  '<li class="' +
                  (i < idx ? "done" : i === idx ? "now" : "") +
                  '">' +
                  l +
                  "</li>",
            ).join("") +
            "</ol>";
         return (t || inf.todo) + list;
      }
      if (ui.step === 2 && S.bot[staffKey].askPrazo)
         return "Escreva quantos dias ele precisa ou a data. Use <kbd>Tab</kbd> ou <kbd>→</kbd> para preencher a sugestão.";
      if (ui.step === 4) {
         const chat = S.chats[staffKey];
         const last = chat[chat.length - 1];
         if (last && last.daily && !last.answered)
            return (
               "Começou o dia: o " +
               N +
               " recebeu o resumo das tarefas abertas. Toque em <b>Ver tarefas</b> e escolha a <b>#" +
               (liveCase(S) || {}).num +
               "</b>."
            );
         const pending = S.bot[staffKey].pending;
         if (last?.list && !last.answered) {
            return "Toque em <b>Ver tarefas</b> e escolha a solicitação que deseja atender.";
         }
         if (pending) {
            const task = " para a tarefa <b>#" + pending.num + "</b>";
            switch (pending.step) {
               case "choice":
                  return (
                     "Escolha <b>Enviar foto</b>, <b>Escrever o que fez</b> ou <b>Só concluir</b>" +
                     task +
                     ". O registro é opcional."
                  );
               case "note":
                  return (
                     "Escreva o que foi feito. Use <kbd>Tab</kbd> ou <kbd>→</kbd> para preencher o exemplo, ou toque no <b>microfone</b> para gravar um áudio" +
                     task +
                     "."
                  );
               case "photo":
                  return (
                     "Escolha a foto <b>sugerida</b> ou escreva uma observação" +
                     task +
                     "."
                  );
               case "more":
                  return (
                     "Adicione uma foto, escreva uma observação ou grave um áudio. Use <kbd>Tab</kbd> ou <kbd>→</kbd> para preencher o exemplo de texto" +
                     task +
                     "."
                  );
               case "confirm":
                  return (
                     "Toque em <b>Concluir agora</b> ou <b>Adicionar mais</b>" +
                     task +
                     "."
                  );
            }
         }
         return "Toque em <b>Concluído</b> na tarefa que deseja finalizar. Para acessar as outras, escreva <b>tarefas</b>.";
      }
      return inf.todo;
   }

   // a mensagem que pede a próxima ação de quem age agora
   function ctaId(who) {
      if (actorOf(ui.step, S) !== who) return null;
      const chat = S.chats[who];
      for (let i = chat.length - 1; i >= 0; i--) {
         const m = chat[i];
         if (
            (m.buttons || m.list?.rows || []).some((b) =>
               D.canChoose(S, who, m, b.id),
            )
         ) {
            return m.id;
         }
         if (m.dir === "out") return null;
      }
      return null;
   }

   function renderPhone(el, who) {
      $(".sb-time", el).textContent = D.fmtTime(S.clock);
      const chat = S.chats[who];
      const seen = ui.rendered[who];
      const cta = ctaId(who);
      let html =
         '<div class="biz-note">Conta comercial do condomínio. Conversa simulada.</div>';
      let hasNew = false;
      chat.forEach((m, i) => {
         const isNew = !seen.has(m.id);
         if (isNew) hasNew = true;
         html += msgHtml(m, chat[i - 1], isNew, m.id === cta, who);
      });
      const body = $(".wa-body", el);
      const visible = ui.tab === who;
      if (visible) chat.forEach((m) => seen.add(m.id));
      const sig =
         chat.length +
         ":" +
         chat
            .map((m) =>
               (m.buttons || m.list?.rows || [])
                  .map((b) => (D.canChoose(S, who, m, b.id) ? 1 : 0))
                  .join(""),
            )
            .join("") +
         ":" +
         D.dayStart(S.clock) +
         ":" +
         cta +
         ":" +
         visible;
      if (body.dataset.sig !== sig) {
         body.innerHTML = html;
         body.dataset.sig = sig;
         if (visible) {
            body.style.scrollBehavior = hasNew ? "smooth" : "auto";
            body.scrollTop = body.scrollHeight;
         }
      }
      // primeira ação da etapa 1: escrever para o Dômio
      const sug = suggestionFor(who);
      const input = $("input", el);
      el.dataset.sug = sug || "";
      input.placeholder = sug || "Mensagem";
      input.classList.toggle("ghost", !!sug);
      $(".wa-input", el).classList.toggle("has-sug", !!sug);
      $("[data-accept]", el).hidden = !sug || !!input.value;
      $(".wa-compose", el).classList.toggle("cta", !!sug && !input.value);
      renderSheet(el, who);
   }

   /* ---------- painel ---------- */
   const panelLogin = D.createPanelLogin({ esc });
   const panelNavigation = D.createPanelNavigation({ icons: I, esc, cap });
   const STATUS = {
      novo: "Aguardando síndico",
      atribuido: "Encaminhada",
      andamento: "Em andamento",
      aguardando: "Concluída",
      fechado: "Encerrada",
      reaberto: "Reaberta",
   };
   const pills = (c) =>
      '<span class="pill ' +
      c.status +
      '">' +
      STATUS[c.status] +
      "</span>" +
      (D.isLate(S, c) ? ' <span class="pill late">Atrasada</span>' : "");
   const inMonth = (t) =>
      t != null &&
      new Date(t).getUTCMonth() === new Date(S.clock).getUTCMonth() &&
      new Date(t).getUTCFullYear() === new Date(S.clock).getUTCFullYear();
   const FILTERS = {
      abertos: { label: "Abertas", f: (c) => D.isOpen(c) },
      andamento: {
         label: "Em andamento",
         f: (c) => ["atribuido", "andamento", "reaberto"].includes(c.status),
      },
      atrasados: { label: "Atrasadas", f: (c) => D.isLate(S, c) },
      concluidos: {
         label: "Concluídas",
         f: (c) => ["aguardando", "fechado"].includes(c.status),
      },
      todos: { label: "Todas", f: () => true },
   };
   // novidades no painel: cada evento novo na linha do tempo conta como 1, igual às mensagens no WhatsApp
   function panelSig() {
      return S.cases.reduce(
         (n, c) => n + c.timeline.filter((e) => e.kind !== "avisado").length,
         0,
      );
   }

   function panelList() {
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
                  inMonth(c.doneAt),
            ),
            "",
         ],
      ];
      let rows = S.cases.filter(FILTERS[P.filter].f);
      if (P.filter === "concluidos")
         rows = rows.slice().sort((a, b) => b.doneAt - a.doneAt);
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
      if (!rows.length)
         h += '<div class="empty">Nenhuma solicitação neste filtro.</div>';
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
            pills(c) +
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
      if (ui.tab === "ricardo") ui.freshCases.clear();
      return h;
   }

   function panelCase() {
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
         pills(c) +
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
         if (c.status === "reaberto")
            box = [
               "warn",
               "Reaberta: " +
                  quem +
                  " disse que ainda não foi resolvido. A " +
                  staff.area +
                  " foi avisada.",
            ];
         else if (D.isLate(S, c))
            box = [
               "warn",
               "Previsão vencida em " +
                  D.fmtDay(c.prazo) +
                  ". O " +
                  staff.nome +
                  " ainda não concluiu e já recebeu lembrete.",
            ];
         else if (
            c.status === "atribuido" &&
            c.timeline.some((e) => e.kind === "lembrete")
         )
            box = [
               "warn",
               "O " +
                  staff.nome +
                  " ainda não assumiu nem deu previsão. Já recebeu lembrete; você foi alertado depois de 24 h.",
            ];
         else if (c.status === "atribuido")
            box = [
               "info",
               "Encaminhada à " +
                  staff.area +
                  " pela categoria. Aguardando o " +
                  staff.nome +
                  " assumir e dizer a previsão.",
            ];
         else if (c.status === "andamento" && c.waiting)
            box = [
               "info",
               "O " +
                  staff.nome +
                  " mandou uma dúvida para a moradora e aguarda a resposta.",
            ];
         else if (c.status === "andamento")
            box = [
               "info",
               "O " +
                  staff.nome +
                  " está cuidando. Previsão: " +
                  D.fmtDayLong(c.prazo) +
                  ".",
            ];
         else if (c.status === "aguardando")
            box = [
               "ok",
               "Concluída pela " +
                  staff.area +
                  ". Aguardando " +
                  quem +
                  " confirmar.",
            ];
         else
            box = [
               "ok",
               c.timeline.some((e) => e.kind === "confirmado")
                  ? "Encerrada: " + quem + " confirmou que foi resolvido."
                  : "Encerrada.",
            ];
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
      if (ui.tab === "ricardo") delete ui.freshTl[c.num];
      return h;
   }
   const fact = (k, v) => "<div><dt>" + k + "</dt><dd>" + v + "</dd></div>";

   function renderPanel() {
      D.panelSelect.close();
      const el = $("#panel");
      $(".browser-url").textContent = panelSignedIn
         ? "Painel Dômio · " + D.CONDO.nome
         : "Dômio · Painel de gestão";
      const main = el.querySelector(".p-main");
      const scroll = main ? main.scrollTop : 0;
      const navigation = el.querySelector(".p-nav-scroll");
      const navScroll = navigation ? navigation.scrollTop : 0;
      el.classList.toggle("is-signed-out", !panelSignedIn);
      if (!panelSignedIn) {
         el.innerHTML = panelLogin.render();
         return;
      }
      const view =
         ui.panel.section === "condominio"
            ? panelNavigation.condo(ui.panel)
            : ui.panel.section === "perfil"
              ? panelNavigation.profile()
              : ui.panel.view === "case"
                ? panelCase()
                : panelList();
      el.innerHTML =
         panelNavigation.sidebar(S, ui.panel) +
         '<div class="p-main">' +
         view +
         '</div><div class="toast-zone">' +
         ui.toasts
            .map(
               (t) =>
                  '<button class="toast" data-case="' +
                  t.num +
                  '">' +
                  t.html +
                  "</button>",
            )
            .join("") +
         '<div class="p-update-slot" role="status" aria-live="polite" aria-atomic="true"></div></div>' +
         (pendingCondoNavigation
            ? '<div class="p-discard-backdrop"><div class="card p-discard-dialog" role="alertdialog" aria-modal="true" aria-labelledby="condo-discard-title"><h3 id="condo-discard-title">Descartar alterações?</h3><p>Você tem alterações que ainda não foram salvas.</p><div class="p-form-actions"><button class="btn btn-primary" data-condo-stay>Continuar editando</button><button class="btn btn-ghost" data-condo-discard>Descartar alterações</button></div></div></div>'
            : "");
      D.panelSelect.mount(el);
      renderPanelNotice();
      if (ui.panel.keepScroll) el.querySelector(".p-main").scrollTop = scroll;
      el.querySelector(".p-nav-scroll").scrollTop = navScroll;
      ui.panel.keepScroll = true;
   }

   function clearPanelNotice() {
      if (panelNoticeTimer !== null) {
         clearTimeout(panelNoticeTimer);
         panelNoticeTimer = null;
      }
      panelNotice = null;
   }

   function renderPanelNotice() {
      const slot = $(".p-update-slot", $("#panel"));
      if (!slot) {
         return;
      }
      if (!panelNotice) {
         slot.innerHTML = "";
         slot.dataset.noticeId = "";
         return;
      }
      if (slot.dataset.noticeId !== String(panelNotice.id)) {
         slot.dataset.noticeId = String(panelNotice.id);
         slot.innerHTML =
            '<div class="p-update-toast"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg><span>' +
            esc(panelNotice.text) +
            "</span></div>";
      }
      slot
         .querySelector(".p-update-toast")
         ?.classList.toggle("is-leaving", panelNotice.closing);
   }

   function showPanelNotice(text) {
      clearPanelNotice();
      if (!panelSignedIn) {
         return;
      }
      const notice = { id: ++panelNoticeSequence, text, closing: false };
      panelNotice = notice;
      renderPanelNotice();
      panelNoticeTimer = setTimeout(() => {
         if (panelNotice !== notice) {
            return;
         }
         notice.closing = true;
         renderPanelNotice();
         panelNoticeTimer = setTimeout(() => {
            if (panelNotice === notice) {
               clearPanelNotice();
               renderPanelNotice();
            }
         }, PANEL_NOTICE_FADE);
      }, PANEL_NOTICE_DURATION);
   }

   function panelSettings() {
      if (D.staffSettings.draft) {
         return D.staffSettings;
      }
      if (D.residentSettings.draft) {
         return D.residentSettings;
      }
      return D.unitSettings.draft ? D.unitSettings : D.condoSettings;
   }

   function focusPanelDraft() {
      $(
         D.staffSettings.draft
            ? "#staff-nome"
            : D.residentSettings.draft
              ? "#resident-nome"
              : D.unitSettings.draft
                ? "#unit-identificacao"
                : "#condo-nome",
         $("#panel"),
      )?.focus();
   }

   function requestCondoLeave(action) {
      cancelTransition();
      if (!panelSettings().dirty()) {
         panelSettings().cancel();
         action();
         return;
      }
      pendingCondoNavigation = action;
      renderPanel();
      $("[data-condo-stay]", $("#panel"))?.focus();
   }

   function onCondoInput(e) {
      const input = e.target;
      if (!panelSignedIn && input.closest("[data-login-form]")) {
         if (!panelSignedIn) {
            panelLogin.update(input.name, input.value);
         }
         return;
      }
      if (!panelSignedIn || pendingCondoNavigation) {
         return;
      }
      if (input.closest("[data-profile-form]")) {
         if (input.name === "whatsapp" && e.type === "input") {
            input.value = D.profileSettings.formatWhatsapp(input.value);
         }
         D.profileSettings.update(input.name, input.value);
         return;
      }
      if (input.closest("[data-profile-password-form]")) {
         D.profileSettings.updatePassword(input.name, input.value);
         return;
      }
      if (input.closest("[data-condo-form]")) {
         if (input.name === "cep" && /^\d{0,8}$/.test(input.value)) {
            input.value = input.value.replace(/^(\d{5})(\d+)/, "$1-$2");
         }
         D.condoSettings.update(input.name, input.value);
         return;
      }
      if (input.closest("[data-staff-form]")) {
         D.staffSettings.update(input.name, input.value);
         return;
      }
      if (input.closest("[data-resident-form]")) {
         D.residentSettings.update(input.name, input.value);
         return;
      }
      if (
         ui.panel.section === "condominio" &&
         ui.panel.page === "moradores" &&
         !D.residentSettings.draft
      ) {
         if (input.matches("[data-resident-search]")) {
            const position = input.selectionStart;
            ui.panel.residentSearch = input.value.slice(0, 100);
            renderPanel();
            const search = $("#resident-search", $("#panel"));
            search?.focus();
            search?.setSelectionRange?.(position, position);
         } else if (
            input.matches("[data-resident-tower]") &&
            (input.value === "" || D.unitSettings.towers.includes(input.value))
         ) {
            ui.panel.residentTower = input.value;
            renderPanel();
            $("#resident-tower", $("#panel"))?.focus();
         }
         return;
      }
      if (input.closest("[data-unit-form]")) {
         D.unitSettings.update(input.name, input.value);
         return;
      }
      if (
         ui.panel.section !== "condominio" ||
         ui.panel.page !== "unidades" ||
         D.unitSettings.draft
      ) {
         return;
      }
      if (input.matches("[data-unit-search]")) {
         const position = input.selectionStart;
         ui.panel.unitSearch = input.value.slice(0, 80);
         renderPanel();
         const search = $("#unit-search", $("#panel"));
         search?.focus();
         search?.setSelectionRange?.(position, position);
      } else if (
         input.matches("[data-unit-tower]") &&
         (input.value === "" || D.unitSettings.towers.includes(input.value))
      ) {
         ui.panel.unitTower = input.value;
         renderPanel();
         $("#unit-tower", $("#panel"))?.focus();
      }
   }

   function onCondoSubmit(e) {
      if (!panelSignedIn && e.target.matches("[data-login-form]")) {
         e.preventDefault();
         if (panelSignedIn || panelLogin.phase !== "login") {
            return;
         }
         if (!panelLogin.submit()) {
            return;
         }
         cancelTransition();
         panelSignedIn = true;
         ui.panel.section = "pedidos";
         ui.panel.view = "list";
         ui.panel.menuOpen = false;
         ui.panel.accountOpen = false;
         ui.panel.keepScroll = false;
         render();
         return;
      }
      const profileForm = e.target.matches("[data-profile-form]");
      const passwordForm = e.target.matches("[data-profile-password-form]");
      if (profileForm || passwordForm) {
         e.preventDefault();
         if (!panelSignedIn || pendingCondoNavigation) {
            return;
         }
         const settings = D.profileSettings;
         if (passwordForm ? !settings.passwordDraft : !settings.draft) {
            return;
         }
         cancelTransition();
         if (!(passwordForm ? settings.savePassword() : settings.save())) {
            renderPanel();
            const errors = passwordForm
               ? settings.passwordErrors
               : settings.errors;
            const prefix = passwordForm ? "#profile-password-" : "#profile-";
            $(prefix + Object.keys(errors)[0], $("#panel"))?.focus();
            return;
         }
         render();
         $(
            passwordForm ? "[data-profile-password]" : "[data-profile-edit]",
            $("#panel"),
         )?.focus();
         showPanelNotice(
            passwordForm
               ? "Alteração de senha simulada."
               : "Perfil atualizado.",
         );
         return;
      }
      if (D.staffSettings.draft && e.target.matches("[data-staff-form]")) {
         e.preventDefault();
         if (!panelSignedIn || pendingCondoNavigation) {
            return;
         }
         cancelTransition();
         const editing = !!D.staffSettings.draft.id;
         if (!D.staffSettings.save()) {
            renderPanel();
            $(
               "#staff-" + Object.keys(D.staffSettings.errors)[0],
               $("#panel"),
            )?.focus();
            return;
         }
         ui.panel.keepScroll = false;
         render();
         showPanelNotice(
            editing ? "Profissional atualizado." : "Profissional cadastrado.",
         );
         return;
      }
      if (
         D.residentSettings.draft &&
         e.target.matches("[data-resident-form]")
      ) {
         e.preventDefault();
         if (!panelSignedIn || pendingCondoNavigation) {
            return;
         }
         cancelTransition();
         const editing = !!D.residentSettings.draft.id;
         if (!D.residentSettings.save()) {
            renderPanel();
            $(
               "#resident-" + Object.keys(D.residentSettings.errors)[0],
               $("#panel"),
            )?.focus();
            return;
         }
         ui.panel.keepScroll = false;
         render();
         showPanelNotice(
            editing ? "Morador atualizado." : "Morador cadastrado.",
         );
         return;
      }
      if (D.unitSettings.draft && e.target.matches("[data-unit-form]")) {
         e.preventDefault();
         if (!panelSignedIn || pendingCondoNavigation) {
            return;
         }
         cancelTransition();
         const editing = !!D.unitSettings.draft.id;
         if (!D.unitSettings.save()) {
            renderPanel();
            $(
               "#unit-" + Object.keys(D.unitSettings.errors)[0],
               $("#panel"),
            )?.focus();
            return;
         }
         ui.panel.keepScroll = false;
         render();
         showPanelNotice(
            editing ? "Unidade atualizada." : "Unidade cadastrada.",
         );
         return;
      }
      if (!e.target.matches("[data-condo-form]")) {
         return;
      }
      e.preventDefault();
      if (!panelSignedIn || pendingCondoNavigation || !D.condoSettings.draft) {
         return;
      }
      cancelTransition();
      if (!D.condoSettings.save()) {
         renderPanel();
         const key = Object.keys(D.condoSettings.errors)[0];
         $("#condo-" + key, $("#panel"))?.focus();
         return;
      }
      render();
      showPanelNotice("Dados do condomínio atualizados.");
   }

   function onCondoClick(e) {
      const t = (selector) => e.target.closest(selector);
      if (pendingCondoNavigation) {
         if (t("[data-condo-stay]")) {
            pendingCondoNavigation = null;
            renderPanel();
            focusPanelDraft();
         } else if (t("[data-condo-discard]")) {
            const action = pendingCondoNavigation;
            pendingCondoNavigation = null;
            panelSettings().cancel();
            action();
         }
         return true;
      }
      if (!panelSignedIn) {
         return false;
      }
      if (ui.panel.section === "condominio" && ui.panel.page === "equipe") {
         const edit = t("[data-staff-edit]");
         if ((t("[data-staff-new]") || edit) && !D.staffSettings.draft) {
            cancelTransition();
            if (D.staffSettings.begin(edit ? edit.dataset.staffEdit : null)) {
               ui.panel.keepScroll = false;
               render();
               focusPanelDraft();
            }
            return true;
         }
         if (t("[data-staff-cancel]")) {
            D.staffSettings.cancel();
            render();
            $("[data-staff-new]", $("#panel"))?.focus();
            return true;
         }
      }
      if (ui.panel.section === "condominio" && ui.panel.page === "moradores") {
         const edit = t("[data-resident-edit]");
         if ((t("[data-resident-new]") || edit) && !D.residentSettings.draft) {
            cancelTransition();
            if (
               D.residentSettings.begin(edit ? edit.dataset.residentEdit : null)
            ) {
               ui.panel.keepScroll = false;
               render();
               focusPanelDraft();
            }
            return true;
         }
         if (t("[data-resident-cancel]")) {
            D.residentSettings.cancel();
            render();
            $("[data-resident-new]", $("#panel"))?.focus();
            return true;
         }
      }
      if (ui.panel.section === "condominio" && ui.panel.page === "unidades") {
         const edit = t("[data-unit-edit]");
         if ((t("[data-unit-new]") || edit) && !D.unitSettings.draft) {
            cancelTransition();
            if (D.unitSettings.begin(edit ? edit.dataset.unitEdit : null)) {
               ui.panel.keepScroll = false;
               render();
               focusPanelDraft();
            }
            return true;
         }
         if (t("[data-unit-cancel]")) {
            D.unitSettings.cancel();
            render();
            $("[data-unit-new]", $("#panel"))?.focus();
            return true;
         }
      }
      if (t("[data-profile-edit]")) {
         D.profileSettings.begin();
         render();
         $("#profile-nome", $("#panel"))?.focus();
         return true;
      }
      if (t("[data-profile-cancel]")) {
         D.profileSettings.cancel();
         render();
         $("[data-profile-edit]", $("#panel"))?.focus();
         return true;
      }
      if (t("[data-profile-password]")) {
         D.profileSettings.beginPassword();
         render();
         $("#profile-password-atual", $("#panel"))?.focus();
         return true;
      }
      if (t("[data-profile-password-cancel]")) {
         D.profileSettings.cancelPassword();
         render();
         $("[data-profile-password]", $("#panel"))?.focus();
         return true;
      }
      if (t("[data-condo-edit]")) {
         if (ui.panel.section !== "condominio" || ui.panel.page !== "geral") {
            return true;
         }
         cancelTransition();
         D.condoSettings.begin();
         render();
         focusPanelDraft();
         return true;
      }
      if (t("[data-condo-cancel]")) {
         D.condoSettings.cancel();
         render();
         $("[data-condo-edit]", $("#panel"))?.focus();
         return true;
      }
      return false;
   }

   function onCondoKeydown(e) {
      if (!pendingCondoNavigation) {
         return false;
      }
      if (e.key === "Escape") {
         e.preventDefault();
         pendingCondoNavigation = null;
         renderPanel();
         focusPanelDraft();
      } else if (e.key === "Tab") {
         e.preventDefault();
         const stay = $("[data-condo-stay]", $("#panel"));
         const discard = $("[data-condo-discard]", $("#panel"));
         (document.activeElement === stay ? discard : stay)?.focus();
      }
      return true;
   }

   function dismissPanelAccount(e) {
      if (!ui.panel.accountOpen) {
         return false;
      }
      const escape = e.type === "keydown" && e.key === "Escape";
      const outside = e.type === "click" && !e.target.closest(".p-account");
      if (!escape && !outside) {
         return false;
      }
      ui.panel.accountOpen = false;
      renderPanel();
      if (escape) {
         e.preventDefault();
         $("[data-panel-account]", $("#panel"))?.focus();
      }
      return true;
   }

   function onPanelNavigationClick(e) {
      const P = ui.panel;
      const t = (selector) => e.target.closest(selector);
      let b;
      if (!panelSignedIn) {
         if (t("[data-login-toggle]")) {
            panelLogin.toggle();
            renderPanel();
            $("#login-password", $("#panel"))?.focus();
         }
         if (t("[data-login-help]")) {
            panelLogin.help();
            render();
         }
         if (t("[data-login-back]")) {
            panelLogin.back();
            render();
            $("#login-email", $("#panel"))?.focus();
         }
         return true;
      }
      if (t("[data-panel-logout]")) {
         if (panelSettings().draft) {
            requestCondoLeave(() => onPanelNavigationClick(e));
            return true;
         }
         cancelTransition();
         clearPanelNotice();
         panelSignedIn = false;
         panelLogin.logout();
         if (panelLogoutTimer !== null) {
            clearTimeout(panelLogoutTimer);
         }
         panelLogoutTimer = setTimeout(() => {
            panelLogoutTimer = null;
            panelLogin.ready();
            if (ui.tab === "ricardo") {
               render();
               $("#login-email", $("#panel"))?.focus();
            } else {
               renderPanel();
            }
         }, PANEL_LOGOUT_DELAY);
         P.menuOpen = false;
         P.accountOpen = false;
         ui.toasts = [];
         render();
         return true;
      }
      if (t("[data-panel-account]")) {
         cancelTransition();
         P.accountOpen = !P.accountOpen;
         render();
         const target = P.accountOpen
            ? "#panel-account-menu [data-nav]"
            : "[data-panel-account]";
         $(target, $("#panel"))?.focus();
         return true;
      }
      if (t("[data-panel-menu]") || t("[data-panel-group]")) {
         cancelTransition();
         P.accountOpen = false;
         if (t("[data-panel-menu]")) {
            P.menuOpen = !P.menuOpen;
         } else {
            P.condoOpen = P.condoOpen === false;
         }
         render();
         return true;
      }
      if ((b = t("[data-condo-page]"))) {
         if (
            !Object.keys(panelNavigation.pages).includes(b.dataset.condoPage)
         ) {
            return true;
         }
         navigatePanel("condominio", b.dataset.condoPage);
         return true;
      }
      if ((b = t("[data-nav]"))) {
         navigatePanel(b.dataset.nav);
         return true;
      }
      return false;
   }

   function onPanelClick(e) {
      const P = ui.panel;
      const t = (sel) => e.target.closest(sel);
      let b;
      if (onCondoClick(e) || onPanelNavigationClick(e)) {
         return;
      }
      if ((b = t("[data-case]"))) {
         if (panelSettings().draft) {
            return requestCondoLeave(() => onPanelClick(e));
         }
         cancelTransition();
         P.section = "pedidos";
         P.menuOpen = false;
         P.view = "case";
         P.num = Number(b.dataset.case);
         P.resp = "joao";
         P.keepScroll = false;
         if (b.classList.contains("toast"))
            ui.toasts = ui.toasts.filter((x) => x.num !== P.num);
         return render();
      }
      if (t("[data-back]")) {
         return navigatePanel("pedidos");
      }
      if ((b = t("[data-filter]"))) {
         if (!Object.keys(FILTERS).includes(b.dataset.filter)) {
            return;
         }
         cancelTransition();
         P.filter = b.dataset.filter;
         return render();
      }
      if ((b = t("[data-resp]"))) {
         P.resp = b.dataset.resp;
         return render();
      }
      if (t("[data-assign]"))
         return dispatch({ type: "assign", num: P.num, resp: P.resp });
   }

   function navigatePanel(section, page = "geral") {
      if (
         !panelSignedIn ||
         !["pedidos", "condominio", "perfil"].includes(section)
      ) {
         return;
      }
      if (
         section === "condominio" &&
         !Object.keys(panelNavigation.pages).includes(page)
      ) {
         return;
      }
      if (
         panelSettings().draft &&
         (D.staffSettings.draft ||
            D.residentSettings.draft ||
            D.unitSettings.draft ||
            section !== "condominio" ||
            page !== "geral")
      ) {
         return requestCondoLeave(() => navigatePanel(section, page));
      }
      cancelTransition();
      const P = ui.panel;
      P.section = section;
      P.accountOpen = false;
      if (section === "condominio") {
         P.page = page;
         P.condoOpen = true;
      }
      if (section === "pedidos") {
         P.view = "list";
      }
      P.menuOpen = false;
      P.keepScroll = false;
      render();
   }

   let toastSeq = 0;
   function toast(html, num) {
      if (
         !panelSignedIn ||
         ((ui.panel.section || "pedidos") === "pedidos" &&
            ui.panel.view === "case" &&
            ui.panel.num === num)
      ) {
         return;
      }
      const id = ++toastSeq;
      ui.toasts.push({ id, html, num });
      if (ui.toasts.length > 2) ui.toasts.shift();
      setTimeout(() => {
         ui.toasts = ui.toasts.filter((x) => x.id !== id);
         renderPanel();
      }, 5000);
   }

   /* ---------- etapas, abas e explicação ---------- */
   function renderSteps() {
      let h = '<div class="steps-inner">';
      for (let k = 1; k <= 6; k++) {
         const inf = stepInfo(k, snaps[k] || S);
         const state =
            k === ui.step
               ? "current"
               : snaps[k]
                 ? k < ui.step
                    ? "done"
                    : "ahead"
                 : "future";
         h +=
            (k > 1
               ? '<span class="step-line ' +
                 (k <= ui.step ? "on" : "") +
                 '"></span>'
               : "") +
            '<button class="step ' +
            state +
            '" data-step="' +
            k +
            '" title="Etapa ' +
            k +
            " · " +
            esc(inf.short) +
            (state === "done" ? " (clique para voltar no tempo)" : "") +
            '" ' +
            (snaps[k] ? "" : "disabled") +
            ' aria-current="' +
            (k === ui.step ? "step" : "false") +
            '">' +
            '<span class="step-n">' +
            (state === "done" ? "✓" : k) +
            '</span><span class="step-l">' +
            esc(inf.short) +
            "</span></button>";
      }
      $("#steps").innerHTML = h + "</div>";
   }

   function unread(who) {
      if (who === ui.tab) return 0;
      if (who === "ricardo") return Math.max(0, panelSig() - ui.seen.ricardo);
      return Math.max(0, S.chats[who].length - ui.seen[who]);
   }

   function renderTabs() {
      const actor = actorOf(ui.step, S);
      const showMarcos = staffOf(S) === "marcos" || ui.tab === "marcos";
      const tabs = [
         "fernanda",
         staffOf(S) === "marcos" ? "marcos" : "joao",
         "ricardo",
      ];
      if (showMarcos && !tabs.includes("marcos")) tabs.splice(2, 0, "marcos");
      $("#tabs").innerHTML = tabs
         .map((w) => {
            const n = unread(w);
            return (
               '<button role="tab" data-tab="' +
               w +
               '" class="tab' +
               (ui.tab === w ? " on" : "") +
               (actor === w ? " actor" : "") +
               '" aria-selected="' +
               (ui.tab === w) +
               '">' +
               "<b>" +
               WHO[w].name +
               (actor === w ? "<em>age agora</em>" : "") +
               "</b><span>" +
               WHO[w].role +
               "</span>" +
               (n
                  ? '<i aria-label="' +
                    n +
                    (n > 1 ? " novidades" : " novidade") +
                    '">' +
                    (n > 9 ? "9+" : n) +
                    "</i>"
                  : "") +
               "</button>"
            );
         })
         .join("");
   }

   function renderExplain() {
      $(".explain").classList.toggle("reading-confirmation", !!ui.transition);
      const inf = stepInfo(ui.step, S);
      const panelInfo =
         ui.tab === "ricardo"
            ? panelSignedIn
               ? panelNavigation.info(true, ui.panel)
               : panelLogin.info()
            : null;
      if (panelInfo) {
         Object.assign(inf, panelInfo, { action: null });
         inf.sees.ricardo = panelInfo.why;
      }
      if (ui.tab === "fernanda") {
         const conversation = {
            after_query: {
               title:
                  {
                     created: "Solicitação aberta",
                     services: "Outros serviços",
                     completed: "Solicitação encerrada",
                     reopened: "Recado encaminhado",
                  }[S.bot.fernanda.topic] || "Suas solicitações",
               why: "Confira o andamento e escolha como deseja continuar.",
            },
            closed: {
               title: "Conversa encerrada",
               why: "Suas solicitações e os avisos de acompanhamento continuam ativos.",
            },
            outros: {
               title: "Outros serviços",
               why: "Escolha o serviço que deseja consultar nesta conversa.",
            },
         }[S.bot.fernanda.step];
         if (conversation) {
            Object.assign(inf, conversation);
         }
      }
      const actor = actorOf(ui.step, S);
      const staffKey = staffOf(S);
      if (ui.transition) {
         const pending = ui.transition;
         $("#tab-sees").textContent =
            "Leia a confirmação na tela atual antes de continuar.";
         $("#explain").innerHTML =
            '<div class="ex-head"><p class="ex-kicker">A seguir: ' +
            esc(WHO[pending.actor].name) +
            '</p><button class="ex-min" data-guide-min>' +
            (guideMin ? "Expandir" : "Recolher") +
            '</button></div><h2>Leia a confirmação</h2><div class="persona-transition" id="persona-transition"></div>';
         return;
      }
      const sees = { fernanda: inf.sees.fernanda, ricardo: inf.sees.ricardo };
      sees[staffKey] = inf.sees.staff;
      const W = WHO[ui.tab];
      $("#tab-sees").innerHTML =
         (sees[ui.tab]
            ? "<b>" +
              cap(W.art) +
              " " +
              W.name.toLowerCase() +
              " vê:</b> " +
              esc(sees[ui.tab].charAt(0).toLowerCase() + sees[ui.tab].slice(1))
            : "") +
         (ui.tab !== actor
            ? ' <button class="link" data-tab="' +
              actor +
              '">Ir para quem age →</button>'
            : "");
      let h =
         '<div class="ex-head"><p class="ex-kicker">Etapa ' +
         ui.step +
         " de 6 · " +
         esc(inf.short) +
         "</p>" +
         '<button class="ex-min" data-guide-min title="' +
         (guideMin ? "Expandir o guia" : "Recolher para uma faixa") +
         '">' +
         (guideMin ? "Expandir" : "Recolher") +
         "</button></div>" +
         "<h2>" +
         esc(inf.title) +
         '</h2><p class="ex-why">' +
         esc(inf.why) +
         "</p>";
      h +=
         '<div class="ex-todo"><p class="lbl">O que fazer agora</p><p>' +
         todoNow(inf) +
         "</p>";
      if (inf.action)
         h +=
            '<button class="btn btn-primary" data-action="' +
            inf.action.id +
            '">' +
            inf.action.label +
            "</button>";
      h += "</div>";
      $("#explain").innerHTML = h;
   }

   // guia: coluna completa ou cartão compacto por cima da tela (como os players de demo interativa)
   let guideMin = false;
   try {
      guideMin = localStorage.getItem("domio-guia") === "min";
   } catch (e) {}
   function applyGuide() {
      document.body.classList.toggle("guide-min", guideMin);
      const b = document.getElementById("guide-toggle");
      if (b) b.setAttribute("aria-pressed", String(!guideMin));
   }
   function setGuide(min) {
      guideMin = min;
      try {
         localStorage.setItem("domio-guia", min ? "min" : "full");
      } catch (e) {}
      applyGuide();
      renderExplain();
      renderTransitionNotice();
   }
   function toggleFullscreen() {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (document.documentElement.requestFullscreen)
         document.documentElement.requestFullscreen();
   }

   function updateTransitionCountdown() {
      const pending = ui.transition;
      if (!pending) {
         return;
      }
      const count = $("#persona-transition [data-transition-seconds]");
      if (count) {
         count.textContent = String(Math.ceil(pending.remaining / 1000));
      }
   }

   function renderTransitionNotice() {
      const el = $("#persona-transition");
      if (!el) {
         return;
      }
      const pending = ui.transition;
      el.hidden = !pending;
      if (!pending) {
         el.innerHTML = "";
         return;
      }
      el.innerHTML =
         '<div class="persona-transition-head"><div><strong role="status">Próxima tela: ' +
         esc(WHO[pending.actor].name) +
         "</strong><p>" +
         (pending.paused
            ? "Continue quando terminar de ler."
            : "Leia a confirmação antes de continuar.") +
         "</p></div>" +
         (pending.paused
            ? '<span class="persona-transition-count">Pausado</span>'
            : '<span class="persona-transition-count" role="timer" aria-label="Tempo restante para a troca de persona" aria-live="off"><span data-transition-seconds>' +
              Math.ceil(pending.remaining / 1000) +
              "</span>s</span>") +
         '</div><div class="persona-transition-actions"><button class="btn btn-primary" data-action="transition-now">Ir agora</button>' +
         (pending.paused
            ? ""
            : '<button class="btn btn-ghost" data-action="transition-pause">Ler com calma</button>') +
         "</div>";
   }

   function renderHandoff() {
      const el = $("#handoff");
      if (!ui.handoff) {
         el.classList.remove("show");
         return;
      }
      el.textContent = ui.handoff.text;
      el.classList.remove("show");
      void el.offsetWidth; // reinicia a animação
      el.classList.add("show");
   }

   /* ---------- render geral ---------- */
   function render() {
      $("#clock").textContent = D.fmtDay(S.clock) + " · " + D.fmtTime(S.clock);
      // a aba visível precisa estar na tela antes de rolar a conversa até o fim
      $$("#screen-host .pane").forEach((p) =>
         p.classList.toggle("on", p.dataset.pane === ui.tab),
      );
      renderPhone($("#ph-fernanda"), "fernanda");
      renderPhone($("#ph-joao"), "joao");
      renderPhone($("#ph-marcos"), "marcos");
      renderPanel();
      if (ui.tab === "ricardo") ui.seen.ricardo = panelSig();
      else ui.seen[ui.tab] = S.chats[ui.tab].length;
      $("#screen-host").classList.toggle("wide", ui.tab === "ricardo");
      renderSteps();
      renderTabs();
      renderExplain();
      renderTransitionNotice();
      if (ui.handoff && !ui.handoff.shown) {
         ui.handoff.shown = true;
         renderHandoff();
      }
   }

   function switchTab(w) {
      if (!w) {
         return;
      }
      if (w !== ui.tab && panelSettings().draft) {
         return requestCondoLeave(() => switchTab(w));
      }
      const hadTransition = !!ui.transition;
      cancelTransition();
      if (w === ui.tab) {
         if (hadTransition) {
            render();
         }
         return;
      }
      ui.panel.accountOpen = false;
      ui.tab = w;
      // ao abrir uma conversa, mostra as mensagens novas com animação
      const body = $("#ph-" + w + " .wa-body");
      if (body) body.dataset.sig = "";
      render();
   }

   /* ---------- início ---------- */
   function init() {
      boot();
      phoneShell($("#ph-fernanda"), "fernanda");
      phoneShell($("#ph-joao"), "joao");
      phoneShell($("#ph-marcos"), "marcos");
      $("#panel").addEventListener("click", onPanelClick);
      $("#panel").addEventListener("input", onCondoInput);
      $("#panel").addEventListener("change", onCondoInput);
      $("#panel").addEventListener("submit", onCondoSubmit);
      document.addEventListener("visibilitychange", onVisibilityChange);
      document.addEventListener("click", (e) => {
         dismissPanelAccount(e);
         const tab = e.target.closest("[data-tab]");
         if (tab) return switchTab(tab.dataset.tab);
         const st = e.target.closest("[data-step]");
         if (st && !st.disabled) return goStep(Number(st.dataset.step));
         const act = e.target.closest("[data-action]");
         if (act) {
            if (act.dataset.action === "transition-now") {
               return finishTransition();
            }
            if (act.dataset.action === "transition-pause") {
               return pauseTransition();
            }
            if (act.dataset.action === "next_day")
               return dispatch({ type: "next_day", num: liveCase(S).num });
            if (act.dataset.action === "restart") return restart();
         }
      });
      $("#reset").addEventListener("click", restart);
      applyGuide();
      $("#guide-toggle").addEventListener("click", () => setGuide(!guideMin));
      $(".explain").addEventListener("click", (e) => {
         if (e.target.closest("[data-guide-min]")) setGuide(!guideMin);
      });
      $("#fullscreen").addEventListener("click", toggleFullscreen);
      document.addEventListener("keydown", (e) => {
         if (onCondoKeydown(e)) {
            return;
         }
         if (dismissPanelAccount(e)) {
            return;
         }
         if (
            e.target.closest("input, textarea, select, [role=combobox]") ||
            e.metaKey ||
            e.ctrlKey ||
            e.altKey
         )
            return;
         if (e.key === "g" || e.key === "G") setGuide(!guideMin);
         if (e.key === "f" || e.key === "F") toggleFullscreen();
      });
      $("#notes").addEventListener("change", (e) =>
         document.body.classList.toggle("no-notes", !e.target.checked),
      );
      $("#intro-go").addEventListener("click", () => {
         $("#intro").hidden = true;
         $("#ph-fernanda input").focus({ preventScroll: true });
      });
      render();
   }
   function restart() {
      boot();
      render();
   }

   document.addEventListener("DOMContentLoaded", init);
})();
