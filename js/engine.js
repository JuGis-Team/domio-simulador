/* Dômio · simulador · motor
   Estado + redutor determinístico: as mesmas ações, aplicadas ao mesmo estado inicial,
   geram o mesmo resultado (base para sincronizar janelas no modo Teste). */
(function () {
   const D = (window.Domio = window.Domio || {});
   const MIN = 60000,
      H = 60 * MIN,
      DAY = 24 * H;
   Object.assign(D, { MIN, H, DAY });

   // Captura a data local do dispositivo uma vez por abertura. UTC representa o horário
   // fictício, sem conversão de fuso ao exibir datas ou avançar pelas ações.
   const today = new Date();
   D.START = Date.UTC(
      today.getFullYear(),
      today.getMonth(),
      today.getDate(),
      8,
      40,
   );

   D.CONDO = {
      nome: "Residencial Parque das Acácias",
      unidades: 216,
      torres: 2,
      cidade: "São Paulo",
   };

   D.CATS = {
      manutencao: "Manutenção",
      barulho: "Barulho ou convivência",
      outro: "Outro assunto",
   };
   // sem lista de lugares (D-043): a moradora diz onde é na própria descrição
   // roteamento direto pela categoria (D-031): sem passar pelo síndico
   D.ROUTE = { manutencao: "joao", barulho: "marcos", outro: null };
   D.STAFF = {
      // sempre pelo cargo, nunca pelo nome da pessoa
      joao: {
         nome: "zelador",
         Nome: "Zelador",
         area: "zeladoria",
         label: "Zelador",
      },
      marcos: {
         nome: "porteiro",
         Nome: "Porteiro",
         area: "portaria",
         label: "Porteiro",
      },
   };

   /* ---------- datas (tudo em UTC = horário local da simulação) ---------- */
   const WD = [
      "domingo",
      "segunda",
      "terça",
      "quarta",
      "quinta",
      "sexta",
      "sábado",
   ];
   const WDS = ["dom.", "seg.", "ter.", "qua.", "qui.", "sex.", "sáb."];
   const p2 = (n) => String(n).padStart(2, "0");
   const dt = (ms) => new Date(ms);
   D.fmtTime = (ms) =>
      p2(dt(ms).getUTCHours()) + ":" + p2(dt(ms).getUTCMinutes());
   D.fmtDM = (ms) =>
      p2(dt(ms).getUTCDate()) + "/" + p2(dt(ms).getUTCMonth() + 1);
   D.fmtDay = (ms) => WDS[dt(ms).getUTCDay()] + ", " + D.fmtDM(ms);
   D.fmtDayLong = (ms) => WD[dt(ms).getUTCDay()] + ", " + D.fmtDM(ms);
   D.fmtFull = (ms) => D.fmtDay(ms) + " · " + D.fmtTime(ms);
   D.dayStart = (ms) => ms - (ms % DAY);
   D.weekday = (ms) => WD[dt(ms).getUTCDay()];
   D.endOfDay = (ms) => D.dayStart(ms) + DAY - MIN;

   /* ---------- helpers do redutor ---------- */
   function push(s, who, m) {
      m.id = "m" + s.seq.msg++;
      if (m.t == null) m.t = s.clock;
      s.chats[who].push(m);
      return m;
   }
   // mensagem do Dômio para o celular `who`
   function bot(s, who, text, extra) {
      const last = s.lastUser[who];
      const template = last == null || s.clock - last > DAY; // fora da janela de 24 h
      return push(
         s,
         who,
         Object.assign({ dir: "in", text: text || "", template }, extra || {}),
      );
   }
   // mensagem enviada pelo dono do celular
   function me(s, who, text, extra) {
      s.lastUser[who] = s.clock;
      return push(
         s,
         who,
         Object.assign({ dir: "out", text: text || "" }, extra || {}),
      );
   }
   const tick = (s, m) => (s.clock += (m == null ? 1 : m) * MIN);
   function tl(s, c, kind, label, extra) {
      c.timeline.push(Object.assign({ t: s.clock, kind, label }, extra || {}));
   }
   D.findCase = (s, num) => s.cases.find((c) => c.num === Number(num));
   D.isOpen = (c) =>
      ["novo", "atribuido", "andamento", "reaberto"].includes(c.status);
   D.isLate = (s, c) => D.isOpen(c) && c.prazo != null && s.clock > c.prazo;
   D.shortDesc = (c) => {
      const t = (c.resumo || c.desc || D.CATS[c.cat]).trim();
      return t.length > 58
         ? t.slice(0, 56) + "…"
         : t.charAt(0).toUpperCase() + t.slice(1);
   };

   /* ---------- imagem de status (D-037) ----------
     No produto, um renderizador no servidor preenche um modelo com os dados e gera um PNG (sem IA).
     Aqui o "card" é desenhado pela interface com os mesmos dados. Os dados vão também no texto. */
   D.STAGES = ["Aberta", "Encaminhada", "Em andamento", "Concluída"];
   function card(c, stage, title, rows) {
      return { num: c.num, stage, title, rows };
   }
   // código aleatório do link de status (D-038): nunca o número da solicitação
   D.statusToken = (num) => {
      const A = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      let x = (num * 2654435761) % 4294967296,
         out = "";
      for (let i = 0; i < 10; i++) {
         x = (x * 1103515245 + 12345) % 2147483648;
         out += A[x % A.length];
      }
      return out;
   };
   const link = (c) => ({ label: "Ver detalhes", num: c.num });
   const anexosTxt = (n) => (n ? n + (n > 1 ? " fotos" : " foto") : "nenhum");

   /** Unidade atual da persona do roteiro; o motor isolado mantém a referência inicial. */
   D.residentApto = () =>
      D.residentSettings?.unitFor("fernanda")?.identificacao || "84B";

   /* ---------- Fernanda (moradora) ---------- */
   const START_BTNS = [
      { id: "nova", label: "Nova solicitação" },
      { id: "minhas", label: "Minhas solicitações" },
      { id: "outros", label: "Outros serviços" },
   ];
   const AFTER_QUERY_BTNS = [
      { id: "nova", label: "Nova solicitação" },
      { id: "outros", label: "Outros serviços" },
      { id: "encerrar", label: "Encerrar conversa" },
   ];
   const CAT_ROWS = [
      {
         id: "manutencao",
         label: "Manutenção",
         desc: "Algo quebrado, vazando ou sem funcionar",
      },
      {
         id: "barulho",
         label: "Barulho ou convivência",
         desc: "Perturbação ou incômodo",
      },
      { id: "outro", label: "Outro assunto", desc: "Vai para o síndico" },
   ];
   const OUTROS_ROWS = [
      { id: "encomendas", label: "Encomendas", desc: "Pacotes na portaria" },
      { id: "reservas", label: "Reservar espaço", desc: "Em breve" },
      {
         id: "gestao",
         label: "Falar com a gestão",
         desc: "Assunto do condomínio, vai para o síndico",
      },
      {
         id: "suporte",
         label: "Suporte Dômio",
         desc: "Algo não funcionou aqui no chat",
      },
   ];
   const idle = (s) => (s.bot.fernanda = { step: "idle", draft: {}, miss: 0 });

   // A navegação de uma conversa anterior não pode interromper um preenchimento atual.
   function disableConversationButtons(s) {
      s.chats.fernanda.forEach((m) => {
         if (
            (m.buttons || m.list?.rows || []).some((b) =>
               ["nova", "minhas", "outros", "continuar", "encerrar"].includes(
                  b.id,
               ),
            )
         ) {
            m.disabled = true;
         }
      });
   }

   function sendMenu(s) {
      disableConversationButtons(s);
      bot(
         s,
         "fernanda",
         "Oi! Aqui é o Dômio, do *" +
            D.CONDO.nome +
            "*.\nComo posso ajudar?\n\nSe travar em algum momento, escreva *ajuda*.",
         {
            buttons: START_BTNS,
         },
      );
      s.bot.fernanda = { step: "start", draft: {}, miss: 0 };
   }

   // "ajuda" a qualquer momento, ou depois de 2 mensagens não entendidas (D-035)
   function sendHelp(s) {
      disableConversationButtons(s);
      bot(s, "fernanda", "Posso te ajudar de outro jeito. Escolha uma opção:", {
         buttons: [
            { id: "gestao", label: "Falar com a gestão" },
            { id: "suporte", label: "Suporte Dômio" },
            { id: "inicio", label: "Voltar ao início" },
         ],
      });
      s.bot.fernanda = { step: "help", draft: {}, miss: 0 };
   }

   /* ---------- IA assistiva (D-044) ----------
     No produto: um modelo de linguagem lê a mensagem (ou a transcrição do áudio) e devolve
     categoria, lugar e resumo; compara com as solicitações abertas do condomínio.
     Ela só SUGERE: a moradora confere no resumo, e quem encaminha é a regra fixa por categoria.
     Se a IA falhar ou não tiver certeza, o Dômio cai no menu.
     Aqui no simulador a "leitura" é roteirizada por palavras-chave, para a demonstração ser previsível. */
   const norm = (t) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
   const CAT_HINTS = {
      barulho:
         /barulh|som alto|musica|festa|grit|latid|latindo|obra|furadeira|marte|briga|fumac|cheiro|vizinh|perturb|incomod/,
      manutencao:
         /vaz|agua|goteira|infiltr|entup|lampada|luz|apag|queimad|elevador|portao|quebr|estrag|torneira|cano|rachad|tomada|interfone|porta |ralo|esgoto|mofo|piso|vidro|grade|bomba|camera/,
   };
   const PLACE_RE =
      /\b(garagem|subsolo|hall(?: d[aoe] (?:torre [ab]|[\wº]+))?|elevador(?: social| de servico)?|salao de festas|salao|academia|piscina|quadra|playground|portaria|jardim|rampa(?: da garagem)?|escada|corredor|telhado|apartamento de cima|apto de cima|vizinho de cima|torre [ab]|vaga \d+|\d+º andar|apto \d+\w?)\b/g;
   const STOP = new Set([
      "para",
      "perto",
      "desde",
      "mais",
      "muito",
      "esta",
      "estao",
      "tem",
      "oi",
      "que",
      "uma",
      "uns",
      "dois",
      "faz",
      "dias",
      "aqui",
      "agora",
      "hoje",
      "andar",
      "torre",
   ]);
   const stems = (t) =>
      new Set(
         norm(t)
            .split(/[^a-z0-9º]+/)
            .filter((w) => w.length >= 4 && !STOP.has(w))
            .map((w) => w.slice(0, 5)),
      );
   const REWRITE = [
      [/^tem agua vazando/i, "Vazamento de água"],
      [/^ta vazando/i, "Vazamento"],
      [/^esta vazando/i, "Vazamento"],
   ];
   D.ai = {
      read(text) {
         const n = norm(text);
         const hits = Object.keys(CAT_HINTS).map((k) => [
            k,
            (n.match(new RegExp(CAT_HINTS[k].source, "g")) || []).length,
         ]);
         hits.sort((a, b) => b[1] - a[1]);
         const cat =
            hits[0][1] > 0 && hits[0][1] > hits[1][1] ? hits[0][0] : null;
         // lugar: trechos do próprio texto, na ordem em que aparecem (nada de lista cadastrada)
         const places = [];
         let m;
         PLACE_RE.lastIndex = 0;
         while ((m = PLACE_RE.exec(n))) {
            const orig = text.substr(m.index, m[0].length);
            if (!places.some((p) => norm(p).includes(m[0]))) places.push(orig);
         }
         const onde = places.length ? cap(places.join(", ")) : null;
         let resumo = text
            .trim()
            .replace(/^(oi|ola|olá|bom dia|boa tarde|boa noite)[,!.\s]*/i, "");
         resumo = resumo.split(/(?<=[.!?])\s/)[0].replace(/[.!?]+$/, "");
         const rn = norm(resumo);
         for (const [re, to] of REWRITE)
            if (re.test(rn)) {
               resumo = to + resumo.slice(rn.match(re)[0].length);
               break;
            }
         if (resumo.length > 80) resumo = resumo.slice(0, 78) + "…";
         return { cat, onde, resumo: cap(resumo) };
      },
      similar(s, d) {
         const mine = stems(d.desc + " " + (d.onde || ""));
         let best = null,
            score = 1;
         s.cases.forEach((c) => {
            if (!D.isOpen(c) || c.cat !== d.cat || c.owner === "fernanda")
               return;
            const n = [...stems(c.desc)].filter((w) => mine.has(w)).length;
            if (n > score) {
               best = c;
               score = n;
            }
         });
         return best;
      },
   };

   // plano B: a IA não teve certeza do tipo (ou a moradora quer corrigir), então o Dômio pergunta pelo menu
   function askCat(s, unsure) {
      bot(
         s,
         "fernanda",
         unsure ? "Não tive certeza do tipo. Sobre o que é?" : "Sobre o que é?",
         {
            list: {
               button: "Ver opções",
               title: "Sobre o que é?",
               rows: CAT_ROWS,
            },
            note: unsure
               ? "A IA não teve certeza da categoria. Nesse caso o Dômio não chuta: pergunta pelo menu."
               : undefined,
         },
      );
      s.bot.fernanda.step = "cat";
   }
   function askDesc(s) {
      bot(
         s,
         "fernanda",
         "Me conta o que está acontecendo e onde. Pode escrever do seu jeito ou mandar um áudio.",
      );
      s.bot.fernanda.step = "desc";
   }
   // depois da descrição: a IA lê, e o Dômio só pergunta o que faltou
   function afterDesc(s) {
      const st = s.bot.fernanda;
      const d = st.draft;
      const r = D.ai.read(d.desc);
      if (!d.cat) {
         d.cat = r.cat;
         d.aiCat = !!r.cat;
      }
      if (!d.onde) d.onde = r.onde;
      d.resumo = r.resumo;
      if (!d.cat) return askCat(s, true);
      if (d.cat === "manutencao" && !d.onde) {
         bot(
            s,
            "fernanda",
            "Onde fica? Pode escrever do seu jeito, por exemplo “hall da torre A, 3º andar”.",
         );
         st.step = "onde";
         return;
      }
      if (!st.fixing && !d.dupChecked) {
         d.dupChecked = true;
         const dup = D.ai.similar(s, d);
         if (dup) {
            const resp = dup.resp
               ? "Responsável: " +
                 D.STAFF[dup.resp].area +
                 (dup.prazo ? " · previsão " + D.fmtDay(dup.prazo) : "")
               : "Com o síndico, aguardando responsável";
            bot(
               s,
               "fernanda",
               "Achei uma solicitação aberta parecida:\n\n*#" +
                  dup.num +
                  "* · " +
                  D.shortDesc(dup) +
                  "\n" +
                  resp +
                  "\n\nÉ o mesmo problema?",
               {
                  buttons: [
                     { id: "seguir:" + dup.num, label: "Sim, me avise também" },
                     { id: "novo", label: "É outro problema" },
                  ],
                  note: "A IA comparou com as solicitações abertas do condomínio. Quem decide se é a mesma é a moradora.",
               },
            );
            st.step = "dup";
            return;
         }
      }
      return st.fixing ? summary(s) : askMedia(s);
   }
   function askMedia(s) {
      bot(
         s,
         "fernanda",
         "Quer mandar foto ou vídeo? Ajuda quem for resolver a chegar preparado.",
         {
            buttons: [
               { id: "fmedia", label: "Enviar foto ou vídeo" },
               { id: "fnomedia", label: "Não precisa" },
            ],
         },
      );
      s.bot.fernanda.step = "media_q";
   }
   // confirmação antes de abrir (D-036): o que a IA entendeu, para a moradora conferir (D-044)
   function summary(s) {
      const st = s.bot.fernanda;
      const d = st.draft;
      st.fixing = false;
      const assunto =
         D.CATS[d.cat] + (d.cat === "outro" ? " · para o síndico" : "");
      bot(
         s,
         "fernanda",
         "*Entendi assim:*\n\n*Assunto:* " +
            assunto +
            (d.onde ? "\n*Onde:* " + d.onde : "") +
            "\n*Resumo:* " +
            d.resumo +
            "\n*Anexos:* " +
            anexosTxt((d.photos || []).length) +
            "\n\nPosso abrir a solicitação?",
         {
            buttons: [
               { id: "fopen", label: "Abrir solicitação" },
               { id: "ffix", label: "Corrigir" },
               { id: "fcancel", label: "Cancelar" },
            ],
            note:
               (d.aiCat
                  ? "Assunto, lugar e resumo sugeridos pela IA"
                  : "Lugar e resumo sugeridos pela IA") +
               " a partir do que a moradora escreveu. Ela confere antes de abrir: a IA não abre nem encaminha nada sozinha. No simulador, a leitura da IA é roteirizada.",
         },
      );
      st.step = "confirm";
   }

   function createCase(s) {
      const st = s.bot.fernanda;
      const d = st.draft;
      const num = s.seq.case++;
      const photos = d.photos || [];
      const c = {
         num,
         cat: d.cat || "manutencao",
         local: null,
         onde: d.onde || null,
         resumo: d.resumo || null,
         desc: d.desc || "",
         photo: photos[0] || null,
         photos,
         owner: "fernanda",
         morador: "Moradora",
         apto: D.residentApto(),
         status: "novo",
         resp: null,
         prazo: null,
         createdAt: s.clock,
         watchers: [],
         timeline: [],
         live: true,
      };
      tl(
         s,
         c,
         "aberto",
         "Solicitação aberta pela moradora no WhatsApp" +
            (photos.length ? " · " + anexosTxt(photos.length) : "") +
            (d.aiCat
               ? " · categoria sugerida pela IA e confirmada por ela"
               : ""),
      );
      s.cases.unshift(c);
      const offerUpdatedCases = hasNewResidentCase(s);
      const resp = D.ROUTE[c.cat];
      bot(
         s,
         "fernanda",
         "Pronto! Abri sua solicitação *#" +
            num +
            "*.\n\n" +
            (resp
               ? "Encaminhei para a *" +
                 D.STAFF[resp].area +
                 "*. Você recebe aqui a previsão assim que alguém assumir."
               : "Encaminhei para o *síndico*, que vai ver quem cuida. Te aviso aqui quando alguém assumir."),
         {
            card: card(c, resp ? 1 : 0, "Solicitação #" + num + " aberta", [
               ["Assunto", D.CATS[c.cat] + (c.onde ? " · " + c.onde : "")],
               ["Com quem está", resp ? cap(D.STAFF[resp].area) : "Síndico"],
               ["Previsão", "quando alguém assumir"],
            ]),
            link: link(c),
            ...(offerUpdatedCases ? nextConversationActions(s) : {}),
         },
      );
      if (offerUpdatedCases) {
         s.bot.fernanda = {
            step: "after_query",
            topic: "created",
            draft: {},
            miss: 0,
         };
      } else {
         idle(s);
      }
      if (resp)
         route(
            s,
            c,
            resp,
            "Encaminhada automaticamente à " +
               D.STAFF[resp].area +
               " (categoria " +
               D.CATS[c.cat] +
               ")",
         );
   }
   const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

   // manda a tarefa para quem executa; quem executa escolhe a previsão ao assumir
   const PRAZO_BTNS = (num) => [
      { id: "prazo:" + num + ":0", label: "Hoje" },
      { id: "prazo:" + num + ":1", label: "Amanhã" },
      { id: "prazo:" + num + ":outro", label: "Outro prazo" },
   ];
   D.PRAZO_BTNS = PRAZO_BTNS;
   D.taskText = (num, cat, onde, desc, apto) =>
      "*Nova tarefa #" +
      num +
      "* · " +
      D.CATS[cat] +
      (onde ? "\n📍 " + onde : "") +
      (desc ? "\n“" + desc + "”" : "") +
      "\nSolicitação do apto " +
      apto +
      "\n\n*Quando você consegue resolver?*";
   function route(s, c, resp, label) {
      const staff = D.STAFF[resp];
      c.status = "atribuido";
      c.resp = resp;
      tl(s, c, "atribuido", label);
      (c.photos || (c.photo ? [c.photo] : [])).forEach((p) =>
         bot(s, resp, "", { photo: p }),
      );
      bot(
         s,
         resp,
         D.taskText(c.num, c.cat, c.onde, c.resumo || c.desc, c.apto),
         { buttons: PRAZO_BTNS(c.num) },
      );
      tl(s, c, "avisado", staff.label + " recebeu a tarefa no WhatsApp", {
         channel: true,
      });
   }
   // "Outro prazo": o executor escreve quantos dias ou a data (WhatsApp só permite 3 botões)
   const NUM_WORDS = {
      um: 1,
      uma: 1,
      dois: 2,
      duas: 2,
      tres: 3,
      quatro: 4,
      cinco: 5,
      seis: 6,
      sete: 7,
      oito: 8,
      nove: 9,
      dez: 10,
      quinze: 15,
      vinte: 20,
      trinta: 30,
   };
   const WEEK = [
      "domingo",
      "segunda",
      "terca",
      "quarta",
      "quinta",
      "sexta",
      "sabado",
   ];
   D.parsePrazo = (text, clock) => {
      const n = text
         .toLowerCase()
         .normalize("NFD")
         .replace(/[\u0300-\u036f]/g, "");
      const today = D.dayStart(clock);
      let m = n.match(/(\d{1,2})\/(\d{1,2})/);
      if (m) {
         const y = new Date(clock).getUTCFullYear();
         let t = Date.UTC(y, Number(m[2]) - 1, Number(m[1]));
         if (t < today) t = Date.UTC(y + 1, Number(m[2]) - 1, Number(m[1]));
         return Math.round((t - today) / D.DAY);
      }
      if (/\bhoje\b/.test(n)) return 0;
      if (/\bamanha\b/.test(n)) return 1;
      if (/semana que vem|proxima semana/.test(n)) return 7;
      const wd = WEEK.findIndex((d) => n.includes(d));
      if (wd >= 0) {
         const cur = new Date(clock).getUTCDay();
         return (wd - cur + 7) % 7 || 7;
      }
      m =
         n.match(/(\d+|[a-z]+)\s*(dias?|semanas?|mes|meses)\b/) ||
         n.match(/^\s*(\d+)\s*$/);
      if (!m) return null;
      const q = /^\d+$/.test(m[1]) ? Number(m[1]) : NUM_WORDS[m[1]];
      if (!q) return null;
      const unit = m[2] || "dias";
      return (
         q * (unit.startsWith("semana") ? 7 : unit.startsWith("mes") ? 30 : 1)
      );
   };
   // na tarefa assumida: concluir ou tirar uma dúvida com quem pediu (D-046)
   D.TASK_BTNS = (num) => [
      { id: "concl:" + num, label: "Concluído" },
      { id: "duvida:" + num, label: "Tenho uma dúvida" },
   ];
   /** Indica a pausa do roteiro entre a definição do prazo e o avanço de dia. */
   D.isWaitingForNextDay = (s, c) =>
      !!c &&
      c.live &&
      c.owner === "fernanda" &&
      c.status === "andamento" &&
      s.flow.waited !== c.num;
   /** Localiza a tarefa do roteiro que aceita conclusão antecipada por mensagem. */
   D.waitingTask = (s, who) =>
      s.cases.find(
         (c) =>
            c.resp === who &&
            D.isWaitingForNextDay(s, c) &&
            (!s.bot[who].currentTask || s.bot[who].currentTask === c.num),
      );

   const PRAZO_LONGO = 7; // hipótese: acima disso, o síndico é avisado
   const prazoTxt = (s, off, t) =>
      (off === 0 ? "hoje, " : off === 1 ? "amanhã, " : "até ") +
      D.fmtDayLong(t);

   function hasNewResidentCase(s) {
      const listed = s.residentQuery?.caseIds;
      return (
         Array.isArray(listed) &&
         s.cases.some(
            (c) =>
               (c.owner === "fernanda" || c.watchers.includes("fernanda")) &&
               !listed.includes(c.num),
         )
      );
   }

   // O menu completo abre por Continuar conversa; encerrar fica disponível diretamente.
   function nextConversationActions(s) {
      if (s.residentQuery?.topic === "requests" && !hasNewResidentCase(s)) {
         return { buttons: AFTER_QUERY_BTNS };
      }
      return {
         buttons: [
            { id: "continuar", label: "Continuar conversa" },
            AFTER_QUERY_BTNS[2],
         ],
      };
   }

   function offerNextActions(s, text, topic = "requests") {
      disableConversationButtons(s);
      s.residentQuery = { ...s.residentQuery, topic };
      bot(
         s,
         "fernanda",
         text + "\n\nQuer pedir mais alguma coisa ou encerrar por aqui?",
         nextConversationActions(s),
      );
      s.bot.fernanda = { step: "after_query", topic, draft: {}, miss: 0 };
   }

   function listMyCases(s) {
      disableConversationButtons(s);
      const mine = s.cases.filter(
         (c) => c.owner === "fernanda" || c.watchers.includes("fernanda"),
      );
      s.residentQuery = { topic: "requests", caseIds: mine.map((c) => c.num) };
      const lines = mine.slice(0, 5).map((c) => {
         let st;
         if (c.status === "novo") st = "Aberta, aguardando responsável";
         else if (c.status === "fechado")
            st = "Concluída em " + D.fmtDM(c.doneAt);
         else if (c.status === "aguardando")
            st =
               "Concluída em " +
               D.fmtDM(c.doneAt) +
               (c.owner === "fernanda" ? ", aguardando sua confirmação" : "");
         else if (c.status === "atribuido")
            st = "Com a " + D.STAFF[c.resp].area + ", aguardando previsão";
         else
            st =
               "Com a " +
               D.STAFF[c.resp].area +
               " · previsão " +
               D.fmtDay(c.prazo);
         const tag = c.owner === "fernanda" ? "" : " (acompanhando)";
         return "*#" + c.num + "* · " + D.shortDesc(c) + tag + "\n" + st;
      });
      const text = mine.length
         ? "Suas solicitações:\n\n" + lines.join("\n\n")
         : "Você ainda não tem solicitações registradas.";
      offerNextActions(s, text);
   }

   const normTxt = (t) =>
      t
         .toLowerCase()
         .normalize("NFD")
         .replace(/[\u0300-\u036f]/g, "")
         .trim();
   const WAITING_TAP = [
      "start",
      "after_query",
      "cat",
      "media_q",
      "media_more",
      "confirm",
      "fix",
      "outros",
      "help",
      "dup",
   ];
   function fernandaText(s, text) {
      let st = s.bot.fernanda;
      if (/^\s*ajuda\b/i.test(text)) return sendHelp(s);
      // a moradora pode simplesmente contar o problema, sem passar pelo menu: a IA reconhece
      if (
         ["idle", "start", "after_query", "closed"].includes(st.step) &&
         D.ai.read(text).cat
      ) {
         disableConversationButtons(s);
         s.bot.fernanda = st = { step: "desc", draft: {}, miss: 0 };
      }
      if (st.step === "desc") {
         if (st.fixing && st.draft.cat !== "outro") {
            st.draft.cat = null;
            st.draft.aiCat = false;
         }
         st.draft.desc = text;
         st.draft.onde = null;
         return afterDesc(s);
      }
      if (st.step === "onde") {
         st.draft.onde = cap(text.replace(/[.!]+$/, ""));
         return afterDesc(s);
      }
      if (st.step === "reply")
         return replyToStaff(s, D.findCase(s, st.ctx), text);
      if (st.step === "support") {
         bot(
            s,
            "fernanda",
            "Obrigado. A equipe do Dômio recebeu sua mensagem e responde aqui mesmo.",
         );
         return idle(s);
      }
      if (st.step === "reopen_note") {
         const c = D.findCase(s, st.ctx);
         tl(s, c, "nota", "Recado da moradora: “" + text + "”");
         if (c.resp)
            bot(
               s,
               c.resp,
               "Recado da moradora sobre a *#" + c.num + "*:\n“" + text + "”",
            );
         return offerNextActions(
            s,
            "Passei seu recado para a " +
               (c.resp ? D.STAFF[c.resp].area : "administração") +
               ". A solicitação *#" +
               c.num +
               "* continua reaberta. Eu te aviso quando houver uma atualização.",
            "reopened",
         );
      }
      if (WAITING_TAP.includes(st.step) || st.step === "media_wait") {
         // esperando foto e ela escreve que não quer mais: entende e segue
         if (
            ["media_wait", "media_more", "media_q"].includes(st.step) &&
            /\b(so|somente|apenas) (uma|essa|isso)|e so isso|nao (quero|precisa|vou)|sem (foto|mais)|errei|sem querer|engano|pronto|chega|nenhuma|^nao\b/.test(
               normTxt(text),
            )
         ) {
            return summary(s);
         }
         // a última pergunta já foi respondida (toque errado): repete a pergunta com as opções, em vez de mandar procurar acima
         const lastQ = s.chats.fernanda
            .slice()
            .reverse()
            .find((m) => m.dir === "in" && (m.buttons || m.list));
         if (!lastQ || lastQ.answered) {
            if (lastQ)
               bot(s, "fernanda", "Sem problema. " + lastQ.text, {
                  buttons: lastQ.buttons,
                  list: lastQ.list,
               });
            else sendMenu(s);
            return;
         }
         st.miss = (st.miss || 0) + 1;
         if (st.miss >= 2) return sendHelp(s);
         // diz o nome das opções, em vez de mandar procurar
         const opts = lastQ.buttons
            ? lastQ.buttons.map((b) => "*" + b.label + "*")
            : ["*" + lastQ.list.button + "*"];
         const ou =
            opts.length > 1
               ? opts.slice(0, -1).join(", ") + " ou " + opts[opts.length - 1]
               : opts[0];
         bot(
            s,
            "fernanda",
            "Para continuar, toque em " +
               ou +
               (st.step === "media_wait" ? ", ou mande a foto" : "") +
               ". Se travar, escreva *ajuda*.",
         );
         return;
      }
      sendMenu(s);
   }

   function fernandaChoice(s, value) {
      const st = s.bot.fernanda;
      st.miss = 0;
      if (value === "nova" || value === "inicio") {
         if (value === "inicio") return sendMenu(s);
         disableConversationButtons(s);
         s.bot.fernanda = { step: "desc", draft: {}, miss: 0 };
         return askDesc(s);
      }
      if (value === "minhas") {
         return listMyCases(s);
      }
      if (value === "outros") {
         disableConversationButtons(s);
         bot(s, "fernanda", "Outros serviços do condomínio:", {
            list: {
               button: "Ver serviços",
               title: "Outros serviços",
               rows: OUTROS_ROWS,
            },
         });
         st.step = "outros";
         return;
      }
      if (value === "continuar") {
         disableConversationButtons(s);
         bot(s, "fernanda", "Como deseja continuar?", {
            list: {
               button: "Continuar conversa",
               title: "Como deseja continuar?",
               rows: [
                  AFTER_QUERY_BTNS[0],
                  START_BTNS[1],
                  ...AFTER_QUERY_BTNS.slice(1),
               ],
            },
         });
         return;
      }
      if (value === "encerrar") {
         disableConversationButtons(s);
         bot(
            s,
            "fernanda",
            "Tudo bem! Encerramos por aqui. Você continua recebendo as atualizações das suas solicitações. Quando precisar, é só mandar uma mensagem.",
         );
         s.bot.fernanda = { step: "closed", draft: {}, miss: 0 };
         return;
      }
      if (value === "encomendas") {
         return offerNextActions(
            s,
            "Você não tem encomendas na portaria agora. Quando chegar algo, eu te aviso uma vez por dia, às 18h, com tudo o que chegou.",
            "services",
         );
      }
      if (value === "reservas") {
         return offerNextActions(
            s,
            "A reserva de espaços chega em breve por aqui. Por enquanto, fale com a portaria.",
            "services",
         );
      }
      if (value === "gestao") {
         s.bot.fernanda = { step: "desc", draft: { cat: "outro" }, miss: 0 };
         bot(
            s,
            "fernanda",
            "Conte em uma mensagem o assunto. Vai direto para o síndico.",
         );
         return;
      }
      if (value === "suporte") {
         bot(
            s,
            "fernanda",
            "Chamei a equipe do Dômio. Uma pessoa responde aqui mesmo, nesta conversa, em horário comercial.\n\nEnquanto isso, conte o que aconteceu.",
            {
               note: "Hipótese: atendimento humano no mesmo número, em horário comercial. O bot pausa nesta conversa até a pessoa responder.",
            },
         );
         s.bot.fernanda = { step: "support", draft: {}, miss: 0 };
         return;
      }
      // categoria escolhida no menu (plano B ou correção): é ela que encaminha
      if (D.CATS[value]) {
         st.draft.cat = value;
         st.draft.aiCat = false;
         if (st.fixing || !st.draft.desc)
            return st.draft.desc ? summary(s) : askDesc(s);
         return afterDesc(s);
      }
      if (value.startsWith("seguir:")) {
         const c = D.findCase(s, value.slice(7));
         if (!c.watchers.includes("fernanda")) c.watchers.push("fernanda");
         tl(
            s,
            c,
            "seguir",
            "Moradora do " +
               D.residentApto() +
               " pediu para ser avisada também",
         );
         bot(
            s,
            "fernanda",
            "Pronto! Te aviso aqui quando a *#" +
               c.num +
               "* for concluída. Assim ninguém precisa abrir a mesma solicitação duas vezes.",
         );
         return idle(s);
      }
      if (value === "novo") return askMedia(s);
      if (value === "fmedia" || value === "fmore") {
         // sempre com uma saída na própria mensagem, para quem tocou sem querer
         const n = (st.draft.photos || []).length;
         bot(
            s,
            "fernanda",
            value === "fmedia"
               ? "Pode mandar. Se forem várias, mande uma de cada vez."
               : "Pode mandar.",
            {
               buttons: [
                  n
                     ? { id: "fdone", label: "Não, é só isso" }
                     : { id: "fnomedia", label: "Seguir sem foto" },
               ],
            },
         );
         st.step = "media_wait";
         return;
      }
      if (value === "fnomedia" || value === "fdone") return summary(s);
      if (value === "fopen") return createCase(s);
      if (value === "fcancel") {
         bot(
            s,
            "fernanda",
            "Tudo bem, não abri nada. Se precisar, é só mandar uma mensagem.",
         );
         return idle(s);
      }
      if (value === "ffix") {
         st.fixing = true;
         bot(s, "fernanda", "O que você quer corrigir?", {
            buttons: [
               { id: "fix:assunto", label: "Assunto" },
               { id: "fix:desc", label: "Descrição" },
               { id: "fix:anexos", label: "Anexos" },
            ],
         });
         st.step = "fix";
         return;
      }
      if (value === "fix:assunto") return askCat(s);
      if (value === "fix:desc") {
         bot(
            s,
            "fernanda",
            "Pode contar de novo, com o lugar. Eu leio outra vez.",
         );
         st.step = "desc";
         return;
      }
      if (value === "fix:anexos") {
         st.draft.photos = [];
         return askMedia(s);
      }
      if (value.startsWith("sim:")) {
         const c = D.findCase(s, value.slice(4));
         c.status = "fechado";
         c.closedAt = s.clock;
         tl(
            s,
            c,
            "confirmado",
            "Moradora confirmou pelo WhatsApp que foi resolvido",
         );
         return offerNextActions(
            s,
            "Que bom! A solicitação *#" + c.num + "* foi encerrada.",
            "completed",
         );
      }
      if (value.startsWith("nao:")) {
         const c = D.findCase(s, value.slice(4));
         c.status = "reaberto";
         c.reopened = (c.reopened || 0) + 1;
         tl(
            s,
            c,
            "reaberto",
            "Moradora respondeu que ainda não foi resolvido · solicitação reaberta",
         );
         const staff = D.STAFF[c.resp];
         bot(
            s,
            c.resp,
            "*Solicitação #" +
               c.num +
               " reaberta*\nA moradora do " +
               c.apto +
               " disse que ainda não foi resolvido." +
               (c.desc ? "\n“" + c.desc + "”" : "") +
               "\n\n*Quando você consegue voltar lá?*",
            {
               buttons: PRAZO_BTNS(c.num),
            },
         );
         tl(s, c, "avisado", staff.label + " avisado no WhatsApp", {
            channel: true,
         });
         bot(
            s,
            "fernanda",
            "Entendi. Reabri a solicitação *#" +
               c.num +
               "* e avisei a " +
               staff.area +
               " e o síndico.\nConte em uma mensagem o que ainda falta.",
         );
         s.bot.fernanda = {
            step: "reopen_note",
            ctx: c.num,
            draft: {},
            miss: 0,
         };
         return;
      }
   }

   function fernandaPhoto(s, photo) {
      const st = s.bot.fernanda;
      if (st.step === "reply")
         return replyToStaff(s, D.findCase(s, st.ctx), null, photo);
      if (["media_q", "media_wait", "media_more"].includes(st.step)) {
         st.draft.photos = (st.draft.photos || []).concat(photo);
         const n = st.draft.photos.length;
         bot(
            s,
            "fernanda",
            "Recebi " +
               (n > 1 ? n + " fotos" : "a foto") +
               ". Quer mandar mais alguma?",
            {
               buttons: [
                  { id: "fmore", label: "Mandar mais" },
                  { id: "fdone", label: "Não, é só isso" },
               ],
            },
         );
         st.step = "media_more";
         return;
      }
      if (st.step === "desc") {
         st.draft.photos = (st.draft.photos || []).concat(photo);
         bot(
            s,
            "fernanda",
            "Foto recebida. Agora conte em uma mensagem o que está acontecendo.",
         );
         return;
      }
      bot(
         s,
         "fernanda",
         "Recebi a foto. Para abrir uma solicitação, toque em *Nova solicitação* depois de mandar um “oi”.",
      );
   }

   /* ---------- equipe (zeladoria e portaria) ---------- */
   function notifyOwner(s, c, text, extra, label) {
      if (c.owner === "fernanda") {
         bot(s, "fernanda", text, extra);
         tl(s, c, "avisado", label || "Moradora avisada no WhatsApp", {
            channel: true,
         });
      } else {
         tl(
            s,
            c,
            "avisado",
            "Morador do " + c.apto + " recebeu o aviso no WhatsApp",
            { channel: true },
         );
      }
   }

   /* ---------- várias tarefas ao mesmo tempo (D-049) ----------
     Toda mensagem diz qual é a tarefa (número + assunto); botões são sempre presos à tarefa;
     "tarefas" (ou texto sem contexto) abre a lista; resumo diário às 8h. */
   const tag = (c) => "*#" + c.num + "* · " + D.shortDesc(c);
   D.taskTag = tag;
   const short = (t, n) => (t.length > n ? t.slice(0, n - 1) + "…" : t);
   function taskStatus(s, c) {
      if (c.status === "atribuido" || c.status === "novo")
         return "sem previsão, falta assumir";
      if (c.status === "reaberto") return "reaberta pela moradora";
      if (D.isLate(s, c)) return "atrasada desde " + D.fmtDM(c.prazo);
      if (D.dayStart(c.prazo) === D.dayStart(s.clock)) return "vence hoje";
      return "previsão " + D.fmtDay(c.prazo);
   }
   const rank = (s, c) =>
      D.isLate(s, c)
         ? 0
         : c.status === "atribuido" || c.status === "reaberto"
           ? 1
           : 2;
   D.openTasks = (s, who) =>
      s.cases
         .filter((c) => c.resp === who && D.isOpen(c))
         .sort(
            (a, b) =>
               rank(s, a) - rank(s, b) || (a.prazo || 0) - (b.prazo || 0),
         );
   function taskList(s, who, text, extra) {
      const list = D.openTasks(s, who);
      if (!list.length)
         return bot(s, who, "Você não tem tarefas abertas agora.");
      bot(
         s,
         who,
         text +
            "\n\n" +
            list
               .map(
                  (c) =>
                     (D.isLate(s, c) ? "⚠️ " : "• ") +
                     tag(c) +
                     "\n_" +
                     taskStatus(s, c) +
                     "_",
               )
               .join("\n\n"),
         Object.assign(
            {
               list: {
                  button: "Ver tarefas",
                  title: "Suas tarefas",
                  rows: list.slice(0, 10).map((c) => ({
                     id: "task:" + c.num,
                     label: short("#" + c.num + " · " + D.shortDesc(c), 24),
                     desc: taskStatus(s, c),
                  })),
               },
            },
            extra || {},
         ),
      );
   }
   D.dailySummary = function (s, who) {
      if (!D.openTasks(s, who).length) return;
      taskList(
         s,
         who,
         "Bom dia! Suas tarefas abertas, das mais urgentes para as outras:",
         {
            template: true,
            daily: true,
            note: "Resumo enviado todo dia no começo do turno (8h), como mensagem modelo. Nenhuma tarefa fica esquecida no meio da conversa.",
         },
      );
   };
   // Uma mensagem substituída permanece no histórico, sem aceitar novas ações.
   function disableTaskButtons(s, who, num) {
      s.chats[who].forEach((m) => {
         if (m.buttons?.some((b) => Number(b.id.split(":")[1]) === num)) {
            m.disabled = true;
         }
      });
   }

   /** Verifica a opção da mensagem e o estado atual antes de renderizar ou executar a ação. */
   D.canChoose = function (s, who, m, value) {
      if (!m || m.answered || m.disabled) {
         return false;
      }
      const options = m.buttons || m.list?.rows || [];
      if (!options.some((option) => option.id === value)) {
         return false;
      }
      if (who === "fernanda") {
         const step = s.bot.fernanda.step;
         if (value === "minhas") {
            return ["start", "after_query"].includes(step);
         }
         if (value === "nova" || value === "outros") {
            return ["start", "after_query"].includes(step);
         }
         if (value === "encerrar" || value === "continuar") {
            return step === "after_query";
         }
         return true;
      }
      if (!D.STAFF[who]) {
         return false;
      }
      const [kind, n] = value.split(":");
      const c = D.findCase(s, n);
      if (!c || c.resp !== who || !D.isOpen(c)) {
         return false;
      }
      if (kind === "task") {
         return true;
      }
      if (kind === "prazo" || kind === "pconf") {
         return ["atribuido", "reaberto"].includes(c.status);
      }
      if (c.status !== "andamento") {
         return false;
      }
      if (kind === "dcancel") {
         return s.bot[who].askDuvida === c.num;
      }
      const pending = s.bot[who].pending;
      if (kind === "concl" || kind === "duvida") {
         return (
            !D.isWaitingForNextDay(s, c) && (!pending || pending.num !== c.num)
         );
      }
      if (!pending || pending.num !== c.num) {
         return false;
      }
      if (["sphoto", "snote", "snophoto"].includes(kind)) {
         return pending.step === "choice";
      }
      if (kind === "ecancel") {
         return pending.early && pending.step === "confirm";
      }
      return ["cfin", "cmore"].includes(kind) && pending.step === "confirm";
   };

   function showTask(s, who, c) {
      const btns =
         c.status === "atribuido" || c.status === "reaberto"
            ? PRAZO_BTNS(c.num)
            : D.TASK_BTNS(c.num);
      bot(
         s,
         who,
         "*Tarefa " +
            "#" +
            c.num +
            "* · " +
            D.CATS[c.cat] +
            (c.onde ? "\n📍 " + c.onde : "") +
            (c.desc ? "\n“" + (c.resumo || c.desc) + "”" : "") +
            "\nApto " +
            c.apto +
            " · " +
            taskStatus(s, c),
         D.isWaitingForNextDay(s, c) ? {} : { buttons: btns },
      );
   }

   function askFinish(s, who, c) {
      disableTaskButtons(s, who, c.num);
      s.bot[who].pending.step = "confirm";
      bot(s, who, "Recebido. Posso concluir a tarefa " + tag(c) + "?", {
         buttons: [
            { id: "cfin:" + c.num, label: "Concluir agora" },
            { id: "cmore:" + c.num, label: "Adicionar mais" },
            ...(s.bot[who].pending.early
               ? [{ id: "ecancel:" + c.num, label: "Cancelar conclusão" }]
               : []),
         ],
      });
      s.bot[who].awaitPhoto = null;
   }

   function staffChoice(s, who, value) {
      const [kind, n, extra] = value.split(":");
      const c = D.findCase(s, n);
      if (!c) return;
      const staff = D.STAFF[who];
      const B = s.bot[who];
      // tocou em outra tarefa: o texto que viria para a anterior não pode cair na errada
      if (
         ["prazo", "pconf", "duvida", "concl", "task", "dcancel"].includes(kind)
      ) {
         B.currentTask = c.num;
         if (B.askDuvida) {
            disableTaskButtons(s, who, B.askDuvida);
         }
         B.askPrazo = null;
         B.askDuvida = null;
         if (B.pending) {
            disableTaskButtons(s, who, B.pending.num);
            B.pending = null;
         }
         B.awaitPhoto = null;
         disableTaskButtons(s, who, c.num);
      }
      if (kind === "task" || kind === "dcancel") {
         return showTask(s, who, c);
      }
      if (kind === "prazo" && extra === "outro") {
         B.askPrazo = c.num;
         bot(
            s,
            who,
            "Quantos dias você precisa para a " +
               tag(c) +
               "? Escreva o número de dias ou a data.\nPor exemplo: “5 dias”, “1 semana” ou “18/12”.",
            {
               note:
                  "Hipótese: previsão acima de " +
                  PRAZO_LONGO +
                  " dias avisa o síndico, porque costuma envolver orçamento, peça ou empresa de fora.",
            },
         );
         return;
      }
      if (kind === "prazo" || kind === "pconf")
         return setPrazo(s, who, c, Number(extra));
      return staffChoiceRest(s, who, value);
   }
   function setPrazo(s, who, c, off) {
      const staff = D.STAFF[who];
      {
         c.status = "andamento";
         c.prazo = D.endOfDay(D.dayStart(s.clock) + off * D.DAY);
         c.tookAt = s.clock;
         if (c.live && c.owner === "fernanda") {
            s.flow.waited = null;
         }
         const quando = prazoTxt(s, off, c.prazo);
         tl(
            s,
            c,
            "assumido",
            staff.Nome +
               " assumiu pelo WhatsApp · previsão " +
               D.fmtDay(c.prazo),
         );
         if (off > PRAZO_LONGO)
            tl(
               s,
               c,
               "nota",
               "Previsão longa (" + off + " dias): síndico avisado no painel",
            );
         bot(
            s,
            who,
            "Combinado! " +
               tag(c) +
               "\nAvisei quem pediu que a previsão é *" +
               quando +
               "*." +
               (D.isWaitingForNextDay(s, c)
                  ? "\nQuando terminar, me avise por mensagem ou áudio."
                  : "\nQuando terminar, toque em *Concluído*."),
            D.isWaitingForNextDay(s, c) ? {} : { buttons: D.TASK_BTNS(c.num) },
         );
         notifyOwner(
            s,
            c,
            "O *" +
               staff.nome +
               "* assumiu sua solicitação *#" +
               c.num +
               "*.\nPrevisão: *" +
               quando +
               "*.\n\nTe aviso aqui quando for concluída.",
            {
               card: card(c, 2, "Em andamento", [
                  ["Com quem está", staff.Nome],
                  ["Desde", D.fmtFull(s.clock)],
                  ["Previsão", D.fmtDay(c.prazo)],
               ]),
               link: link(c),
            },
         );
      }
   }
   function staffChoiceRest(s, who, value) {
      const [kind, n] = value.split(":");
      const c = D.findCase(s, n);
      if (!c) return;
      const staff = D.STAFF[who];
      const B = s.bot[who];
      if (kind === "ecancel") {
         disableTaskButtons(s, who, c.num);
         B.pending = null;
         B.awaitPhoto = null;
         bot(
            s,
            who,
            "Tudo bem. A tarefa " +
               tag(c) +
               " continua em andamento, com o prazo combinado. Quando terminar, me avise por mensagem ou áudio.",
         );
         return;
      }
      // dúvida para a moradora: o Dômio faz a ponte, ninguém vê o telefone de ninguém (D-046)
      if (kind === "duvida") {
         B.askDuvida = c.num;
         bot(
            s,
            who,
            "Escreva sua pergunta sobre a " +
               tag(c) +
               ". Pode ser texto, áudio ou foto.\nEu passo para a moradora sem mostrar o seu número, e a resposta chega aqui.",
            {
               buttons: [{ id: "dcancel:" + c.num, label: "Voltar à tarefa" }],
               note: "O Dômio faz a ponte: equipe e moradores não trocam telefone, e a conversa fica no histórico da solicitação.",
            },
         );
         return;
      }
      if (kind === "concl") {
         B.pending = { num: c.num, photos: [], notes: [], step: "choice" };
         // nem todo serviço dá foto (elétrica, configuração de equipamento): escrever ou gravar áudio vale igual (D-048)
         bot(
            s,
            who,
            "Quer registrar o que foi feito? Pode mandar foto, escrever ou gravar um áudio. É opcional.",
            {
               buttons: [
                  { id: "sphoto:" + c.num, label: "Enviar foto" },
                  { id: "snote:" + c.num, label: "Escrever o que fez" },
                  { id: "snophoto:" + c.num, label: "Só concluir" },
               ],
            },
         );
         return;
      }
      if (kind === "snote") {
         B.pending.step = "note";
         bot(
            s,
            who,
            "Pode escrever ou gravar um áudio contando o que foi feito. A moradora recebe junto com o aviso de conclusão.",
         );
         return;
      }
      if (kind === "sphoto" || kind === "cmore") {
         B.pending.step = kind === "sphoto" ? "photo" : "more";
         bot(
            s,
            who,
            kind === "sphoto"
               ? "Pode mandar a foto."
               : "Pode mandar foto ou escrever.",
         );
         B.awaitPhoto = c.num;
         return;
      }
      if (kind === "snophoto" || kind === "cfin") return finish(s, who, c);
   }

   function finish(s, who, c) {
      const staff = D.STAFF[who];
      const B = s.bot[who];
      if (
         c.resp !== who ||
         c.status !== "andamento" ||
         B.pending?.num !== c.num
      ) {
         return;
      }
      const P = B.pending;
      disableTaskButtons(s, who, c.num);
      B.awaitPhoto = null;
      B.pending = null;
      c.status = "aguardando";
      c.doneAt = s.clock;
      if (P.photos.length) {
         c.donePhotos = P.photos;
         c.donePhoto = P.photos[0];
      }
      if (P.notes.length) c.doneNote = P.notes.join(" ");
      tl(
         s,
         c,
         "concluido",
         "Concluída pelo " +
            staff.nome +
            " pelo WhatsApp" +
            (P.photos.length ? " · com foto" : "") +
            (c.doneNote ? " · “" + c.doneNote + "”" : ""),
         c.donePhoto ? { photo: c.donePhoto } : null,
      );
      bot(
         s,
         who,
         "Obrigado! Tarefa concluída. Avisei quem pediu (apto " + c.apto + ").",
      );
      if (c.owner === "fernanda") {
         P.photos.forEach((p) => bot(s, "fernanda", "", { photo: p }));
         const dias = Math.max(1, Math.round((c.doneAt - c.createdAt) / D.DAY));
         const noPrazo = c.prazo && c.doneAt <= c.prazo;
         notifyOwner(
            s,
            c,
            "✅ Sua solicitação *#" +
               c.num +
               "* foi concluída pela " +
               staff.area +
               "." +
               (c.doneNote
                  ? "\n*Observação do " + staff.nome + ":* “" + c.doneNote + "”"
                  : "") +
               "\n\nFicou resolvido?",
            {
               card: card(c, 3, "Concluída", [
                  ["Concluída por", staff.Nome],
                  [
                     "Tempo total",
                     dias +
                        (dias > 1 ? " dias" : " dia") +
                        (noPrazo ? ", dentro da previsão" : ""),
                  ],
               ]),
               buttons: [
                  { id: "sim:" + c.num, label: "Sim, resolvido" },
                  { id: "nao:" + c.num, label: "Ainda não" },
               ],
            },
         );
      } else {
         notifyOwner(s, c);
      }
      if (c.watchers.includes("fernanda")) {
         bot(
            s,
            "fernanda",
            "✅ A solicitação *#" +
               c.num +
               "* (" +
               D.shortDesc(c) +
               "), que você está acompanhando, foi concluída pela " +
               staff.area +
               ".",
         );
         tl(
            s,
            c,
            "avisado",
            "Moradora do " + D.residentApto() + " avisada no WhatsApp",
            {
               channel: true,
            },
         );
      }
   }

   function staffPhoto(s, who, photo) {
      const B = s.bot[who];
      if (B.askDuvida)
         return askMorador(s, who, D.findCase(s, B.askDuvida), null, photo);
      if (B.pending) {
         B.pending.photos.push(photo);
         return askFinish(s, who, D.findCase(s, B.pending.num));
      }
      taskList(
         s,
         who,
         "Recebi a foto. É de qual tarefa? Escolha na lista e depois toque em *Concluído*:",
      );
   }
   function askMorador(s, who, c, text, photo) {
      if (c.owner === "fernanda") {
         disableConversationButtons(s);
      }
      const B = s.bot[who];
      disableTaskButtons(s, who, c.num);
      B.askDuvida = null;
      c.waiting = true;
      tl(
         s,
         c,
         "duvida",
         D.STAFF[who].Nome +
            " perguntou à moradora: “" +
            (text || "foto") +
            "”",
      );
      if (c.owner === "fernanda") {
         if (photo) bot(s, "fernanda", "", { photo });
         bot(
            s,
            "fernanda",
            "O *" +
               D.STAFF[who].nome +
               "*, que está cuidando da sua solicitação *#" +
               c.num +
               "*, tem uma dúvida:" +
               (text ? "\n\n“" + text + "”" : "") +
               "\n\nResponda aqui mesmo, por texto, áudio ou foto.",
            {
               note: "Hipótese: sem resposta em 24 h, o Dômio lembra a moradora uma vez. Enquanto ela não responde, o atraso não conta contra a equipe.",
            },
         );
         s.bot.fernanda = { step: "reply", ctx: c.num, draft: {}, miss: 0 };
      }
      tl(s, c, "avisado", "Moradora recebeu a dúvida no WhatsApp", {
         channel: true,
      });
      bot(
         s,
         who,
         "Mandei sua pergunta para a moradora. A resposta chega aqui.",
      );
   }
   function replyToStaff(s, c, text, photo) {
      c.waiting = false;
      tl(s, c, "resposta", "Moradora respondeu: “" + (text || "foto") + "”");
      if (photo) bot(s, c.resp, "", { photo });
      bot(
         s,
         c.resp,
         "A moradora respondeu sobre a *#" +
            c.num +
            "*:" +
            (text ? "\n\n“" + text + "”" : ""),
         { buttons: D.TASK_BTNS(c.num) },
      );
      bot(
         s,
         "fernanda",
         "Obrigado! Passei sua resposta para o " + D.STAFF[c.resp].nome + ".",
      );
      idle(s);
   }
   function staffText(s, who, text) {
      const B = s.bot[who];
      if (/^tarefas$/i.test(text.trim())) {
         return taskList(s, who, "Suas tarefas abertas:");
      }
      if (B.askDuvida)
         return askMorador(s, who, D.findCase(s, B.askDuvida), text);
      if (B.askPrazo) {
         const c = D.findCase(s, B.askPrazo);
         const off = D.parsePrazo(text, s.clock);
         if (off == null || off < 0 || off > 90) {
            bot(
               s,
               who,
               "Não entendi o prazo. Escreva o número de dias (por exemplo, “5 dias”) ou a data (por exemplo, “18/12”).",
            );
            return;
         }
         // prazo escrito pode ser mal entendido: confirma antes de avisar a moradora
         B.askPrazo = null;
         const t = D.endOfDay(D.dayStart(s.clock) + off * D.DAY);
         bot(
            s,
            who,
            "Entendi: previsão *" +
               prazoTxt(s, off, t) +
               "*" +
               (off > 1 ? " (" + off + " dias)" : "") +
               ".\nPosso avisar quem pediu?",
            {
               buttons: [
                  { id: "pconf:" + c.num + ":" + off, label: "Confirmar" },
                  { id: "prazo:" + c.num + ":outro", label: "Corrigir" },
               ],
            },
         );
         return;
      }
      if (B.pending) {
         B.pending.notes.push(text);
         return askFinish(s, who, D.findCase(s, B.pending.num));
      }
      const waiting = D.waitingTask(s, who);
      if (waiting) {
         const normalized = normTxt(text);
         const referenced = normalized.match(
            /#\s*(\d+)|\b(?:tarefa|solicitacao)\s+(\d+)/,
         );
         const refersToCurrent =
            !referenced ||
            Number(referenced[1] || referenced[2]) === waiting.num;
         const completed =
            /\b(?:conclui|terminei|finalizei|resolvi)\b|\b(?:tarefa|servico|reparo|solicitacao|problema)\s+(?:ja\s+)?(?:esta\s+|foi\s+)?(?:concluid[oa]|finalizad[oa]|resolvid[oa]|terminad[oa])\b/.test(
               normalized,
            );
         const uncertain = /\b(?:nao|nunca|nem|quando|se|talvez)\b|\?/.test(
            normalized,
         );
         if (refersToCurrent && completed && !uncertain) {
            B.pending = {
               num: waiting.num,
               photos: [],
               notes: [text],
               early: true,
            };
            return askFinish(s, who, waiting);
         }
         bot(
            s,
            who,
            "A tarefa " +
               tag(waiting) +
               " continua em andamento. Se já terminou, me conte o que foi feito por mensagem ou áudio para confirmar a conclusão.",
         );
         return;
      }
      taskList(
         s,
         who,
         /tarefa/i.test(text)
            ? "Suas tarefas abertas:"
            : "Não sei de qual tarefa você está falando. Escolha na lista:",
      );
   }

   /* ---------- painel (síndico) ---------- */
   function assign(s, a) {
      const c = D.findCase(s, a.num);
      if (!c || c.status !== "novo") return;
      route(s, c, a.resp, "Síndico encaminhou à " + D.STAFF[a.resp].area);
   }

   /* ---------- redutor ---------- */
   D.reduce = function (s, a) {
      switch (a.type) {
         case "user_text": {
            const text = String(a.text || "").trim();
            if (!text) return s;
            tick(s);
            me(s, a.who, text);
            if (a.who === "fernanda") fernandaText(s, text);
            else staffText(s, a.who, text);
            return s;
         }
         case "user_choice": {
            const m = s.chats[a.who]?.find((x) => x.id === a.msgId);
            if (!D.canChoose(s, a.who, m, a.value)) {
               return s;
            }
            m.answered = a.value;
            tick(s);
            const quote = (m.text || "").split("\n")[0].replace(/[*_]/g, "");
            me(s, a.who, a.label, { quote });
            if (a.who === "fernanda") fernandaChoice(s, a.value);
            else staffChoice(s, a.who, a.value);
            return s;
         }
         // áudio: a IA transcreve e o Dômio trata a transcrição como texto (D-044)
         case "user_audio": {
            tick(s);
            me(s, a.who, "", { audio: { dur: a.dur || "0:09", tr: a.text } });
            if (a.who === "fernanda") fernandaText(s, a.text);
            else staffText(s, a.who, a.text);
            return s;
         }
         case "user_photo": {
            tick(s);
            me(s, a.who, "", { photo: a.photo });
            if (a.who === "fernanda") fernandaPhoto(s, a.photo);
            else staffPhoto(s, a.who, a.photo);
            return s;
         }
         case "assign":
            tick(s, 2);
            assign(s, a);
            return s;
         case "advance":
            s.clock += a.ms;
            return s;
         case "next_day": {
            const target = D.dayStart(s.clock) + D.DAY + 10 * D.H + 20 * D.MIN;
            if (target > s.clock) {
               const morning = D.dayStart(target) + 8 * D.H;
               s.clock = morning;
               Object.keys(D.STAFF).forEach((w) => D.dailySummary(s, w));
               s.clock = target;
            }
            s.flow = Object.assign({}, s.flow, { waited: a.num });
            return s;
         }
         case "reset":
            return D.initialState();
         default:
            return s;
      }
   };

   D.initialState = function () {
      return D.seed();
   };
})();
