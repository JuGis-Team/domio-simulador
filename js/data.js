/* Dômio · simulador · dados fictícios (condomínio, casos históricos, conversas anteriores, imagens) */
(function () {
   const D = (window.Domio = window.Domio || {});

   // Preserva a distância em dias do histórico em relação ao início original.
   const historyOffset = D.START - Date.UTC(2026, 11, 7, 8, 40);
   // 'MM-DD HH:MM' na base de 2026 → ms no calendário da simulação.
   const T = (s) => {
      const [md, hm] = s.split(" ");
      const [mo, d] = md.split("-").map(Number);
      const [h, mi] = (hm || "09:00").split(":").map(Number);
      return Date.UTC(2026, mo - 1, d, h, mi) + historyOffset;
   };
   const EOD = (md) => T(md + " 23:59");

   // casos históricos e os abertos no início da simulação
   const CASES = [
      // num, cat, local (sem uso desde a D-043: o lugar está na descrição), desc, morador, apto, resp, aberto, atribuído, prazo, assumido, concluído, confirmado, extra
      [
         109,
         "manutencao",
         "garagem",
         "Lâmpada apagada na vaga 58",
         "Marcelo",
         "12A",
         "joao",
         "11-02 08:10",
         "11-02 09:00",
         "11-03",
         "11-02 10:20",
         "11-02 15:40",
         "11-02 18:02",
      ],
      [
         110,
         "barulho",
         "hall_a",
         "Som alto depois das 22h no 7º andar",
         "Sônia",
         "74A",
         "marcos",
         "11-03 22:40",
         "11-04 08:15",
         "11-04",
         "11-04 08:30",
         "11-04 09:10",
         null,
      ],
      [
         111,
         "manutencao",
         "lazer",
         "Ducha da piscina sem pressão",
         "Rafael",
         "93B",
         "joao",
         "11-05 10:05",
         "11-05 11:00",
         "11-08",
         "11-06 09:00",
         "11-10 16:20",
         "11-10 19:00",
      ],
      [
         112,
         "manutencao",
         "elevador",
         "Elevador social da torre A parando entre andares",
         "Helena",
         "52A",
         "joao",
         "11-06 07:50",
         "11-06 08:20",
         "11-07",
         "11-06 08:40",
         "11-07 17:00",
         "11-08 09:00",
      ],
      [
         113,
         "outro",
         "hall_b",
         "Correspondência deixada no hall errado",
         "Tiago",
         "23B",
         "marcos",
         "11-09 11:30",
         "11-09 12:10",
         "11-10",
         "11-09 12:20",
         "11-10 10:00",
         "11-10 12:30",
      ],
      [
         115,
         "manutencao",
         "garagem",
         "Mancha de óleo na rampa da garagem",
         "Bruno",
         "31A",
         "joao",
         "11-12 07:20",
         "11-12 08:00",
         "11-14",
         "11-12 09:30",
         "11-13 11:15",
         "11-13 13:40",
      ],
      [
         116,
         "manutencao",
         "lazer",
         "Rede da quadra rasgada",
         "Pedro",
         "64B",
         "joao",
         "11-14 18:00",
         "11-15 09:00",
         "11-21",
         "11-17 08:30",
         "11-24 15:00",
         "11-24 20:10",
      ],
      [
         117,
         "barulho",
         "lazer",
         "Festa no salão passou do horário",
         "Márcia",
         "81A",
         "marcos",
         "11-15 23:20",
         "11-15 23:30",
         "11-16",
         "11-15 23:32",
         "11-15 23:55",
         null,
      ],
      [
         118,
         "manutencao",
         "hall_a",
         "Porta corta-fogo do 4º andar não fecha",
         "Anderson",
         "42A",
         "joao",
         "11-18 08:00",
         "11-18 08:40",
         "11-20",
         "11-18 09:00",
         "11-20 10:30",
         "11-20 18:00",
         { reopen: ["11-19 10:00", "11-19 18:30"] },
      ],
      [
         119,
         "manutencao",
         "outro_local",
         "Torneira do jardim vazando",
         "Cristina",
         "11B",
         "joao",
         "11-20 09:15",
         "11-20 10:00",
         "11-23",
         "11-21 08:20",
         "11-23 14:00",
         "11-23 17:30",
      ],
      [
         120,
         "manutencao",
         "garagem",
         "Portão de pedestres travando",
         "Luiz",
         "102A",
         "joao",
         "11-23 07:40",
         "11-23 08:10",
         "11-25",
         "11-23 08:30",
         "11-25 16:00",
         "11-25 19:20",
      ],
      [
         122,
         "manutencao",
         "elevador",
         "Botão do 9º andar não acende no elevador da torre B",
         "Juliana",
         "91B",
         "joao",
         "11-26 13:00",
         "11-26 14:00",
         "11-30",
         "11-27 08:00",
         "12-01 11:00",
         "12-01 12:15",
      ],
      [
         123,
         "outro",
         "hall_a",
         "Caixa de correio do 3º andar quebrada",
         "Vera",
         "33A",
         "marcos",
         "11-28 10:00",
         "11-28 11:00",
         "12-01",
         "11-28 11:10",
         "11-30 09:30",
         "11-30 10:00",
      ],
      // abertos no início da simulação
      [
         124,
         "manutencao",
         "lazer",
         "Ralo do salão de festas entupido",
         "Paulo",
         "21A",
         "joao",
         "12-01 07:30",
         "12-01 08:00",
         "12-04",
         "12-01 09:00",
         null,
         null,
         {
            lembretes: [
               [
                  "12-05 08:00",
                  "Previsão vencida: lembrete enviado ao zelador",
                  0,
               ],
               ["12-05 08:00", "Zelador recebeu o lembrete no WhatsApp", 1],
               [
                  "12-05 08:01",
                  "Síndico alertado no painel: previsão vencida",
                  0,
               ],
            ],
         },
      ],
      [
         125,
         "barulho",
         "hall_a",
         "Obra no 5º andar começando antes das 8h",
         "Renata",
         "63A",
         "marcos",
         "12-04 07:40",
         "12-04 08:30",
         "12-07",
         null,
         null,
         null,
         {
            lembretes: [
               [
                  "12-04 11:40",
                  "Sem resposta em 4 h úteis: lembrete enviado ao porteiro",
                  0,
               ],
               ["12-04 11:40", "Porteiro recebeu o lembrete no WhatsApp", 1],
               [
                  "12-05 07:40",
                  "Sem resposta em 24 h: síndico alertado no painel",
                  0,
               ],
            ],
         },
      ],
      [
         121,
         "manutencao",
         "hall_b",
         "Lâmpada queimada no hall do 3º andar da torre B",
         "Carla",
         "132B",
         "joao",
         "12-05 18:20",
         "12-05 19:02",
         "12-08",
         "12-05 19:30",
         null,
         null,
      ],
      [
         126,
         "manutencao",
         "lazer",
         "Infiltração no teto da academia",
         "Eduardo",
         "101B",
         "joao",
         "12-06 21:14",
         "12-06 21:14",
         "12-10",
         "12-07 07:30",
         null,
         null,
      ],
      [
         127,
         "outro",
         "outro_local",
         "Interfone do apartamento não toca",
         "Lúcia",
         "44A",
         null,
         "12-07 07:55",
         null,
         null,
         null,
         null,
         null,
      ],
   ];

   function buildCase(row) {
      let [
         num,
         cat,
         local,
         desc,
         morador,
         apto,
         resp,
         op,
         asg,
         prazo,
         took,
         done,
         conf,
         extra,
      ] = row;
      const staff = resp ? D.STAFF[resp] : null;
      const owner = morador === "Fernanda" ? "fernanda" : null;
      const quem = "Morador do " + apto + " recebeu o aviso no WhatsApp";
      morador = owner ? "Moradora" : "Morador";
      const c = {
         num,
         cat,
         local,
         desc,
         morador,
         apto,
         owner,
         resp,
         photo: null,
         prazo: prazo && took ? EOD(prazo) : null,
         createdAt: T(op),
         watchers: [],
         timeline: [],
         status: "novo",
      };
      const add = (t, kind, label, x) =>
         c.timeline.push(Object.assign({ t: T(t), kind, label }, x || {}));
      const wa = (t, label) => add(t, "avisado", label, { channel: true });
      add(
         op,
         "aberto",
         (owner
            ? "Solicitação aberta pela moradora"
            : "Solicitação aberta pelo morador") + " no WhatsApp",
      );
      if (asg) {
         if (cat !== "outro") asg = op; // encaminhado na hora, pela categoria
         add(
            asg,
            "atribuido",
            cat === "outro"
               ? "Síndico encaminhou à " + staff.area
               : "Encaminhada automaticamente à " +
                    staff.area +
                    " (categoria " +
                    D.CATS[cat] +
                    ")",
         );
         wa(asg, staff.label + " recebeu a tarefa no WhatsApp");
         c.status = "atribuido";
      }
      if (took) {
         add(
            took,
            "assumido",
            staff.Nome +
               " assumiu pelo WhatsApp · previsão " +
               D.fmtDay(EOD(prazo)),
         );
         wa(took, owner ? "Moradora avisada no WhatsApp" : quem);
         c.status = "andamento";
      }
      if (extra && extra.reopen) {
         const [d1, n1] = extra.reopen;
         add(
            d1,
            "concluido",
            "Concluída pelo " + staff.nome + " pelo WhatsApp",
         );
         wa(d1, quem);
         add(
            n1,
            "reaberto",
            "Morador respondeu que ainda não foi resolvido · solicitação reaberta",
         );
         wa(n1, staff.label + " avisado no WhatsApp");
         c.reopened = 1;
      }
      if (done) {
         add(
            done,
            "concluido",
            "Concluída pelo " + staff.nome + " pelo WhatsApp",
         );
         wa(done, owner ? "Moradora avisada no WhatsApp" : quem);
         c.doneAt = T(done);
         c.status = "aguardando";
      }
      // lembretes (hipótese, ver arquitetura.md seção 10)
      ((extra && extra.lembretes) || []).forEach(([t, label, ch]) =>
         ch ? wa(t, label) : add(t, "lembrete", label),
      );
      c.timeline.sort((a, b) => a.t - b.t);
      if (conf) {
         add(
            conf,
            "confirmado",
            (owner ? "Moradora confirmou" : "Morador confirmou") +
               " pelo WhatsApp que foi resolvido",
         );
         c.closedAt = T(conf);
         c.status = "fechado";
      } else if (done) {
         // sem resposta do morador em 48 h: encerrado automaticamente
         const auto = T(done.split(" ")[0] + " 23:59") + 2 * D.DAY;
         c.timeline.push({
            t: auto,
            kind: "confirmado",
            label: "Encerrada automaticamente: sem resposta do morador em 48 h",
         });
         c.closedAt = auto;
         c.status = "fechado";
      }
      return c;
   }

   /* ---------- conversas anteriores ---------- */
   function seedChats(s) {
      let seq = 1;
      const M = (who, t, dir, text, x) => {
         const m = Object.assign(
            { id: "s" + seq++, t: T(t), dir, text: text || "" },
            x || {},
         );
         s.chats[who].push(m);
         return m;
      };
      // a moradora começa sem conversa: o primeiro "Oi" é a etapa 1 do roteiro

      // zelador · tarefas em andamento
      const task = (
         who,
         num,
         cat,
         local,
         desc,
         apto,
         t,
         ans,
         ansLabel,
         tAns,
         quando,
      ) => {
         M(who, t, "in", D.taskText(num, cat, null, desc, apto), {
            template: true,
            buttons: D.PRAZO_BTNS(num),
            answered: ans || undefined,
         });
         if (!ans) return;
         if (ans.endsWith(":outro")) {
            M(who, tAns, "out", "Outro prazo", {
               quote: "Nova tarefa #" + num + " · " + D.CATS[cat],
            });
            M(
               who,
               tAns,
               "in",
               "Quantos dias você precisa para a *#" +
                  num +
                  "*? Escreva o número de dias ou a data.\nPor exemplo: “5 dias”, “1 semana” ou “18/12”.",
            );
            M(who, tAns, "out", ansLabel);
            M(
               who,
               tAns,
               "in",
               "Entendi: previsão *" +
                  quando +
                  "* (3 dias).\nPosso avisar quem pediu?",
               {
                  buttons: [
                     { id: "pconf:" + num + ":3", label: "Confirmar" },
                     { id: "prazo:" + num + ":outro", label: "Corrigir" },
                  ],
                  answered: "pconf:" + num + ":3",
               },
            );
            M(who, tAns, "out", "Confirmar", {
               quote: "Entendi: previsão " + quando + " (3 dias).",
            });
         } else
            M(who, tAns, "out", ansLabel, {
               quote: "Nova tarefa #" + num + " · " + D.CATS[cat],
            });
         M(
            who,
            tAns,
            "in",
            "Combinado! Avisei quem pediu que a previsão é *" +
               quando +
               "*.\nQuando terminar, toque em *Concluído*.",
            { buttons: D.TASK_BTNS(num) },
         );
      };
      task(
         "joao",
         124,
         "manutencao",
         "lazer",
         "Ralo do salão de festas entupido",
         "21A",
         "12-01 07:30",
         "prazo:124:outro",
         "3 dias",
         "12-01 09:00",
         "até " + D.fmtDayLong(EOD("12-04")),
      );
      M(
         "joao",
         "12-05 08:00",
         "in",
         "Lembrete: a tarefa *#124* (ralo do salão de festas) passou da previsão de " +
            D.fmtDayLong(EOD("12-04")) +
            ". Quando terminar, toque em *Concluído* na mensagem acima.",
         { template: true },
      );
      task(
         "joao",
         121,
         "manutencao",
         "hall_b",
         "Lâmpada queimada no hall do 3º andar da torre B",
         "132B",
         "12-05 18:20",
         "prazo:121:outro",
         "3 dias",
         "12-05 19:30",
         "até " + D.fmtDayLong(EOD("12-08")),
      );
      task(
         "joao",
         126,
         "manutencao",
         "lazer",
         "Infiltração no teto da academia",
         "101B",
         "12-06 21:14",
         "prazo:126:outro",
         "3 dias",
         "12-07 07:30",
         "até " + D.fmtDayLong(EOD("12-10")),
      );
      // porteiro · tarefa aguardando
      task(
         "marcos",
         125,
         "barulho",
         "hall_a",
         "Obra no 5º andar começando antes das 8h",
         "63A",
         "12-04 07:40",
         null,
      );
      M(
         "marcos",
         "12-04 11:40",
         "in",
         "Lembrete: a tarefa *#125* ainda está sem previsão. Toque em uma opção na mensagem acima.",
         { template: true },
      );

      s.lastUser = {
         fernanda: null,
         joao: T("12-07 07:30"),
         marcos: T("12-02 14:00"),
      };
   }

   D.seed = function () {
      const s = {
         clock: D.START,
         seq: { msg: 1, case: 128 },
         chats: { fernanda: [], joao: [], marcos: [] },
         bot: {
            fernanda: { step: "idle", draft: {} },
            joao: { awaitPhoto: null, pending: null },
            marcos: { awaitPhoto: null, pending: null },
         },
         lastUser: {},
         flow: { waited: null },
         cases: CASES.map(buildCase).sort((a, b) => b.createdAt - a.createdAt),
      };
      seedChats(s);
      return s;
   };

   /* ---------- imagens ilustrativas (nada de câmera ou galeria real) ---------- */
   const svg = (body) =>
      "data:image/svg+xml;utf8," +
      encodeURIComponent(
         '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">' +
            body +
            "</svg>",
      );

   const garage = (wet) =>
      '<defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6d7179"/><stop offset="1" stop-color="#9a9ea6"/></linearGradient>' +
      '<linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3e4249"/><stop offset="1" stop-color="#565a62"/></linearGradient>' +
      '<radialGradient id="p" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#7fa3c4" stop-opacity=".85"/><stop offset="1" stop-color="#5b7d9c" stop-opacity=".55"/></radialGradient></defs>' +
      '<rect width="400" height="140" fill="url(#w)"/><rect y="140" width="400" height="160" fill="url(#f)"/>' +
      '<rect x="0" y="22" width="400" height="16" fill="#2c2f35"/>' +
      '<rect x="0" y="27" width="400" height="7" fill="' +
      (wet ? "#8b6a4a" : "#9aa3ad") +
      '"/>' +
      (wet
         ? ""
         : '<rect x="176" y="23" width="40" height="15" rx="3" fill="#c9ced4"/><rect x="186" y="21" width="6" height="19" fill="#7b828b"/><rect x="200" y="21" width="6" height="19" fill="#7b828b"/>') +
      '<rect x="300" y="38" width="34" height="210" fill="#b9bcc2"/><rect x="300" y="38" width="34" height="210" fill="url(#w)" opacity=".25"/>' +
      '<rect x="300" y="150" width="34" height="18" fill="#e3c44a"/><rect x="300" y="168" width="34" height="18" fill="#2b2b2b"/>' +
      '<polygon points="40,300 92,150 104,150 64,300" fill="#e8e3c8"/><polygon points="250,300 214,150 226,150 274,300" fill="#e8e3c8"/>' +
      '<text x="150" y="282" font-family="Arial" font-weight="700" font-size="38" fill="#e8e3c8" opacity=".9">32</text>' +
      (wet
         ? '<ellipse cx="190" cy="215" rx="120" ry="34" fill="url(#p)"/><ellipse cx="160" cy="210" rx="40" ry="8" fill="#cfe0ee" opacity=".5"/>' +
           '<path d="M196 38 q-4 10 0 14 q4 -4 0 -14z" fill="#7fa3c4"/><path d="M196 70 q-4 10 0 14 q4 -4 0 -14z" fill="#7fa3c4"/><path d="M196 104 q-4 10 0 14 q4 -4 0 -14z" fill="#7fa3c4"/>' +
           '<ellipse cx="196" cy="186" rx="10" ry="3" fill="#cfe0ee" opacity=".8"/>'
         : '<ellipse cx="190" cy="215" rx="70" ry="14" fill="#7d8189" opacity=".35"/>') +
      '<rect width="400" height="300" fill="#000" opacity=".06"/>';

   D.PHOTOS = {
      vazamento: { label: "Vazamento na garagem", src: svg(garage(true)) },
      pronto: { label: "Cano trocado, piso seco", src: svg(garage(false)) },
      infiltracao: {
         label: "Mancha no teto",
         src: svg(
            '<rect width="400" height="300" fill="#e9e6e0"/><rect y="230" width="400" height="70" fill="#cfc9bf"/>' +
               '<path d="M120 60 q40 -30 90 -5 q50 -10 70 30 q20 40 -30 55 q-40 25 -85 5 q-60 5 -60 -40 q-5 -30 15 -45z" fill="#b9a57d" opacity=".55"/>' +
               '<path d="M150 80 q30 -15 60 0 q35 -5 40 20 q5 25 -30 30 q-30 10 -55 -5 q-30 -5 -15 -45z" fill="#9c8559" opacity=".45"/>' +
               '<rect x="40" y="0" width="12" height="230" fill="#d9d4cb"/><rect x="348" y="0" width="12" height="230" fill="#d9d4cb"/>',
         ),
      },
   };
   D.PHOTO_SETS = {
      fernanda: ["vazamento", "infiltracao"],
      joao: ["pronto"],
      marcos: ["pronto"],
   };
})();
