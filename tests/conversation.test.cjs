const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function setup() {
   const elements = new Map();
   const context = vm.createContext({
      window: {},
      document: {
         addEventListener() {},
         querySelector(selector) {
            if (!elements.has(selector)) {
               elements.set(selector, {
                  innerHTML: "",
                  textContent: "",
                  classList: { toggle() {} },
               });
            }
            return elements.get(selector);
         },
      },
      localStorage: { getItem: () => null },
   });
   for (const file of [
      "engine.js",
      "condo-settings.js",
      "data.js",
      "unit-settings.js",
      "resident-settings.js",
      "staff-settings.js",
      "panel-fields.js",
      "panel-select.js",
      "panel-login.js",
      "panel-navigation.js",
      "panel-requests.js",
   ]) {
      vm.runInContext(
         fs.readFileSync(path.join(__dirname, "../js", file), "utf8"),
         context,
      );
   }
   const uiSource = fs.readFileSync(
      path.join(__dirname, "../js/ui.js"),
      "utf8",
   );
   vm.runInContext(
      uiSource.replace(
         'document.addEventListener("DOMContentLoaded", init);',
         'window.testUi = { explanation(state) { S = state; ui = { tab: "fernanda", step: 1 }; renderExplain(); return document.querySelector("#explain").innerHTML; }, guide(state, step = 1) { S = state; ui = { tab: "fernanda", step }; return todoNow({ todo: "orientação padrão" }); }, suggestion(state, step = 1) { S = state; ui = { tab: "fernanda", step }; return suggestionFor("fernanda"); } };',
      ),
      context,
   );
   const D = context.window.Domio;
   const state = D.initialState();
   const text = (value, who = "fernanda") =>
      D.reduce(state, { type: "user_text", who, text: value });
   const choose = (value, who = "fernanda") => {
      let m = state.chats[who].findLast((m) =>
         D.canChoose(state, who, m, value),
      );
      if (
         !m &&
         who === "fernanda" &&
         state.chats[who].some((message) =>
            D.canChoose(state, who, message, "continuar"),
         )
      ) {
         choose("continuar", who);
         m = state.chats[who].findLast((message) =>
            D.canChoose(state, who, message, value),
         );
      }
      assert.ok(m, "Opção disponível: " + value);
      const option = (m.buttons || m.list.rows).find((b) => b.id === value);
      D.reduce(state, {
         type: "user_choice",
         who,
         msgId: m.id,
         value,
         label: option.label,
      });
      return m;
   };
   const query = () => {
      text("Oi");
      choose("minhas");
      return state.chats.fernanda.at(-1);
   };
   return { D, state, text, choose, query, ui: context.window.testUi };
}

test("consulta vazia oferece três caminhos e guia sem reiniciar a conversa", () => {
   const { state, query, ui } = setup();
   const before = JSON.stringify(state.cases);

   const reply = query();

   assert.match(reply.text, /ainda não tem solicitações/);
   assert.deepEqual(
      Array.from(reply.buttons, (b) => b.label),
      ["Nova solicitação", "Outros serviços", "Encerrar conversa"],
   );
   assert.ok(reply.buttons.every((b) => b.label.length <= 20));
   assert.equal(state.bot.fernanda.step, "after_query");
   assert.equal(JSON.stringify(state.cases), before);
   assert.match(
      ui.guide(state),
      /Nova solicitação.*Outros serviços.*Encerrar conversa/,
   );
   assert.doesNotMatch(ui.guide(state), /Oi|Mandar/);
   assert.equal(ui.suggestion(state), null);
});

test("consulta inclui solicitações próprias e acompanhadas sem alterar seus dados", () => {
   const { D, state, query } = setup();
   D.findCase(state, 124).owner = "fernanda";
   D.findCase(state, 121).watchers.push("fernanda");
   const before = JSON.stringify(state.cases);

   const reply = query();

   assert.match(reply.text, /#124/);
   assert.match(reply.text, /#121.*acompanhando/);
   assert.doesNotMatch(reply.text, /#126/);
   assert.equal(reply.buttons.length, 3);
   assert.equal(JSON.stringify(state.cases), before);
});

test("Nova solicitação após consulta abre diretamente a descrição", () => {
   const { state, query, choose, ui } = setup();
   const previous = query();
   const count = state.chats.fernanda.length;

   choose("nova");

   assert.equal(state.bot.fernanda.step, "desc");
   assert.match(
      state.chats.fernanda.at(-1).text,
      /Me conta o que está acontecendo/,
   );
   assert.doesNotMatch(
      state.chats.fernanda
         .slice(count)
         .map((m) => m.text)
         .join(" "),
      /Oi! Aqui é o Dômio/,
   );
   assert.equal(previous.disabled, true);
   assert.ok(ui.suggestion(state, 4));
   assert.match(ui.guide(state, 4), /novo problema/);
});

test("Outros serviços após consulta preserva as solicitações e abre a lista existente", () => {
   const { state, query, choose, ui } = setup();
   query();
   const before = JSON.stringify(state.cases);

   choose("outros");

   assert.equal(state.bot.fernanda.step, "outros");
   assert.equal(state.chats.fernanda.at(-1).list.button, "Ver serviços");
   assert.match(ui.guide(state), /Ver serviços/);
   assert.equal(JSON.stringify(state.cases), before);
});

test("encerrar preserva solicitações, acompanhamentos, histórico e sequência", () => {
   const { D, state, query, choose, ui } = setup();
   D.findCase(state, 124).owner = "fernanda";
   D.findCase(state, 121).watchers.push("fernanda");
   const before = JSON.stringify(state.cases);
   const sequence = state.seq.case;
   const prompt = query();
   const count = state.chats.fernanda.length;

   choose("encerrar");

   assert.equal(state.bot.fernanda.step, "closed");
   assert.equal(JSON.stringify(state.cases), before);
   assert.equal(state.seq.case, sequence);
   assert.ok(state.clock > D.START);
   assert.ok(state.chats.fernanda.length > count);
   assert.match(
      state.chats.fernanda.at(-1).text,
      /continua recebendo as atualizações/,
   );
   assert.equal(D.canChoose(state, "fernanda", prompt, "encerrar"), false);
   assert.match(ui.guide(state), /Conversa encerrada.*continuam ativos/);
   assert.equal(ui.suggestion(state), null);
});

test("nova mensagem retoma atendimento após encerramento sem reativar botões antigos", () => {
   const { D, state, text, query, choose } = setup();
   const previous = query();
   choose("encerrar");

   text("Oi");
   choose("minhas");

   assert.equal(state.bot.fernanda.step, "after_query");
   assert.equal(D.canChoose(state, "fernanda", previous, "nova"), false);
});

for (const mode of ["após consulta", "após encerramento"]) {
   test("aceita novo problema em texto livre " + mode, () => {
      const { state, query, choose, text } = setup();
      query();
      if (mode === "após encerramento") {
         choose("encerrar");
      }
      const before = state.chats.fernanda.length;

      text("A tomada do jardim está quebrada");

      assert.equal(
         state.bot.fernanda.draft.desc,
         "A tomada do jardim está quebrada",
      );
      assert.notEqual(state.bot.fernanda.step, "start");
      assert.doesNotMatch(
         state.chats.fernanda
            .slice(before)
            .map((m) => m.text)
            .join(" "),
         /Oi! Aqui é o Dômio/,
      );
   });
}

for (const step of [
   "desc",
   "onde",
   "confirm",
   "reply",
   "reopen_note",
   "support",
]) {
   test("menu antigo não interrompe o estado " + step, () => {
      const { D, state, query } = setup();
      const prompt = query();
      state.bot.fernanda = {
         step,
         ctx: 124,
         draft: { desc: "Texto em andamento" },
         miss: 0,
      };
      const before = JSON.stringify(state);

      for (const value of ["nova", "outros", "encerrar"]) {
         D.reduce(state, {
            type: "user_choice",
            who: "fernanda",
            msgId: prompt.id,
            value,
         });
      }

      assert.equal(JSON.stringify(state), before);
   });
}

test("dúvida recebida invalida o menu da consulta e preserva o encaminhamento da resposta", () => {
   const { D, state, query, choose, text } = setup();
   D.findCase(state, 124).owner = "fernanda";
   const previous = query();
   choose("duvida:124", "joao");

   text("Onde fica o ralo?", "joao");
   assert.equal(state.bot.fernanda.step, "reply");
   assert.equal(previous.disabled, true);
   text("No salão, perto da porta.");

   assert.equal(D.canChoose(state, "fernanda", previous, "nova"), false);
   assert.equal(D.findCase(state, 124).waiting, false);
   assert.ok(
      state.chats.joao.some((m) =>
         m.text.includes("No salão, perto da porta."),
      ),
   );
});

test("encerrar não interrompe avisos futuros das solicitações acompanhadas", () => {
   const { D, state, query, choose } = setup();
   D.findCase(state, 124).watchers.push("fernanda");
   query();
   choose("encerrar");
   const count = state.chats.fernanda.length;

   choose("concl:124", "joao");
   choose("snophoto:124", "joao");

   assert.ok(
      state.chats.fernanda
         .slice(count)
         .some(
            (m) =>
               m.text.includes("acompanhando") && m.text.includes("concluída"),
         ),
   );
   assert.ok(D.findCase(state, 124).watchers.includes("fernanda"));
   assert.equal(state.bot.fernanda.step, "closed");
});

test("título e orientação do guia acompanham consulta, serviços e encerramento", () => {
   const { state, query, choose, text, ui } = setup();
   query();
   assert.match(ui.explanation(state), /<h2>Suas solicitações<\/h2>/);
   choose("outros");
   assert.match(ui.explanation(state), /<h2>Outros serviços<\/h2>/);

   text("Oi");
   text("Oi");
   choose("inicio");
   choose("minhas");
   choose("encerrar");

   assert.match(ui.explanation(state), /<h2>Conversa encerrada<\/h2>/);
   assert.doesNotMatch(ui.explanation(state), /A moradora abre a solicitação/);
});

for (const service of ["reservas", "encomendas"]) {
   for (const next of ["nova", "minhas", "outros", "encerrar"]) {
      test(
         "oferece continuidade após " + service + " pelo caminho " + next,
         () => {
            const { D, state, text, choose, ui } = setup();
            const before = JSON.stringify(state.cases);
            text("Oi");
            choose("outros");

            choose(service);

            const reply = state.chats.fernanda.at(-1);
            assert.deepEqual(
               Array.from(reply.buttons, (b) => b.label),
               ["Continuar conversa", "Encerrar conversa"],
            );
            assert.equal(state.bot.fernanda.step, "after_query");
            assert.equal(state.bot.fernanda.topic, "services");
            assert.equal(ui.suggestion(state), null);
            assert.match(ui.explanation(state), /<h2>Outros serviços<\/h2>/);
            assert.doesNotMatch(ui.guide(state), /Confira suas solicitações/);
            assert.match(
               reply.text,
               service === "reservas"
                  ? /reserva de espaços chega em breve/
                  : /não tem encomendas/,
            );
            choose(next);

            assert.equal(
               state.bot.fernanda.step,
               {
                  nova: "desc",
                  minhas: "after_query",
                  outros: "outros",
                  encerrar: "closed",
               }[next],
            );
            assert.equal(JSON.stringify(state.cases), before);
            assert.equal(D.canChoose(state, "fernanda", reply, "nova"), false);
            assert.equal(
               D.canChoose(state, "fernanda", reply, "outros"),
               false,
            );
            assert.equal(
               D.canChoose(state, "fernanda", reply, "encerrar"),
               false,
            );
         },
      );
   }
}

test("oculta a consulta repetida e volta a oferecê-la depois de outro serviço", () => {
   const { D, state, query, choose, ui } = setup();
   const listing = query();
   assert.equal(listing.buttons.length, 3);
   assert.equal(D.canChoose(state, "fernanda", listing, "minhas"), false);

   choose("outros");
   choose("reservas");
   const service = state.chats.fernanda.at(-1);
   assert.equal(service.buttons[0].label, "Continuar conversa");
   assert.equal(D.canChoose(state, "fernanda", service, "continuar"), true);
   assert.match(ui.guide(state), /Continuar conversa.*Encerrar conversa/);
   choose("minhas");

   const refreshed = state.chats.fernanda.at(-1);
   assert.equal(refreshed.buttons.length, 3);
   assert.equal(refreshed.list, undefined);
   assert.equal(D.canChoose(state, "fernanda", service, "minhas"), false);
});

test("nova solicitação depois da consulta oferece acesso à listagem atualizada", () => {
   const { D, state, query, choose, text, ui } = setup();
   query();
   choose("nova");
   text("A tomada do jardim está quebrada");
   choose("fnomedia");

   choose("fopen");

   const created = D.findCase(state, 128);
   const confirmation = state.chats.fernanda.at(-1);
   assert.equal(created.owner, "fernanda");
   assert.equal(confirmation.card.num, 128);
   assert.deepEqual(
      Array.from(confirmation.buttons, (b) => b.label),
      ["Continuar conversa", "Encerrar conversa"],
   );
   assert.equal(confirmation.list, undefined);
   assert.equal(
      D.canChoose(state, "fernanda", confirmation, "continuar"),
      true,
   );
   assert.match(ui.explanation(state), /Solicitação aberta/);
   const before = JSON.stringify(state.cases);
   choose("minhas");

   assert.match(state.chats.fernanda.at(-1).text, /#128/);
   assert.equal(state.chats.fernanda.at(-1).buttons.length, 3);
   assert.equal(JSON.stringify(state.cases), before);
});

test("primeira abertura sem consulta anterior preserva a confirmação do roteiro", () => {
   const { state, choose, text } = setup();
   text("Oi");
   choose("nova");
   text("A tomada do jardim está quebrada");
   choose("fnomedia");

   choose("fopen");

   const confirmation = state.chats.fernanda.at(-1);
   assert.equal(confirmation.card.num, 128);
   assert.equal(confirmation.list, undefined);
   assert.equal(state.bot.fernanda.step, "idle");
});

for (const service of ["reservas", "encomendas"]) {
   test(
      "permite encerrar diretamente após " + service + " sem abrir o menu",
      () => {
         const { state, text, choose } = setup();
         text("Oi");
         choose("outros");
         choose(service);
         const cases = JSON.stringify(state.cases);
         const previousCount = state.chats.fernanda.length;

         choose("encerrar");

         assert.equal(state.bot.fernanda.step, "closed");
         assert.equal(state.chats.fernanda.length, previousCount + 2);
         assert.ok(
            state.chats.fernanda.slice(previousCount).every((m) => !m.list),
         );
         assert.equal(JSON.stringify(state.cases), cases);
      },
   );
}

test("Continuar conversa abre o menu completo e desativa os controles anteriores", () => {
   const { D, state, text, choose } = setup();
   text("Oi");
   choose("outros");
   choose("reservas");
   const prompt = state.chats.fernanda.at(-1);

   choose("continuar");

   const menu = state.chats.fernanda.at(-1);
   assert.deepEqual(
      Array.from(menu.list.rows, (b) => b.id),
      ["nova", "minhas", "outros", "encerrar"],
   );
   assert.equal(menu.buttons, undefined);
   assert.equal(D.canChoose(state, "fernanda", prompt, "continuar"), false);
   assert.equal(D.canChoose(state, "fernanda", prompt, "encerrar"), false);
   const before = JSON.stringify(state);
   D.reduce(state, {
      type: "user_choice",
      who: "fernanda",
      msgId: prompt.id,
      value: "continuar",
   });
   assert.equal(JSON.stringify(state), before);
   choose("minhas");
   assert.equal(state.bot.fernanda.step, "after_query");
});

for (const outcome of ["resolvido", "recado por texto", "recado por áudio"]) {
   for (const next of ["nova", "minhas", "outros", "encerrar"]) {
      test(
         "continua após " +
            outcome +
            " por " +
            next +
            " sem alterar solicitações",
         () => {
            const { D, state, text, choose, ui } = setup();
            text("Oi");
            choose("minhas");
            choose("nova");
            text("Tem um vazamento na garagem, perto da vaga 32.");
            choose("fnomedia");
            choose("fopen");
            choose("prazo:128:1", "joao");
            D.reduce(state, { type: "next_day", num: 128 });
            choose("task:128", "joao");
            choose("concl:128", "joao");
            choose("snophoto:128", "joao");
            const completion = state.chats.fernanda.at(-1);
            const target = D.findCase(state, 128);
            const resolved = outcome === "resolvido";
            const note = "Ainda está pingando perto da parede.";

            choose((resolved ? "sim:" : "nao:") + target.num);
            if (!resolved) {
               assert.equal(state.bot.fernanda.step, "reopen_note");
               assert.equal(state.chats.fernanda.at(-1).buttons, undefined);
               D.reduce(state, {
                  type:
                     outcome === "recado por áudio"
                        ? "user_audio"
                        : "user_text",
                  who: "fernanda",
                  text: note,
                  dur: "0:07",
               });
            }

            const confirmation = state.chats.fernanda.at(-1);
            assert.equal(target.owner, "fernanda");
            assert.equal(target.status, resolved ? "fechado" : "reaberto");
            assert.equal(state.bot.fernanda.step, "after_query");
            assert.equal(
               state.bot.fernanda.topic,
               resolved ? "completed" : "reopened",
            );
            assert.deepEqual(
               Array.from(confirmation.buttons, (b) => b.label),
               ["Continuar conversa", "Encerrar conversa"],
            );
            assert.match(
               confirmation.text,
               resolved ? /#128\* foi encerrada/ : /#128\* continua reaberta/,
            );
            assert.doesNotMatch(
               confirmation.text,
               /roteiro|simulação|avance para o dia seguinte/i,
            );
            assert.match(
               ui.guide(state),
               /Continuar conversa.*Encerrar conversa/,
            );
            assert.match(
               ui.explanation(state),
               resolved ? /Solicitação encerrada/ : /Recado encaminhado/,
            );
            assert.equal(ui.suggestion(state), null);
            assert.equal(
               D.canChoose(state, "fernanda", completion, "sim:128"),
               false,
            );
            assert.equal(
               D.canChoose(state, "fernanda", completion, "nao:128"),
               false,
            );
            if (!resolved) {
               assert.equal(target.reopened, 1);
               assert.equal(
                  target.timeline.filter(
                     (e) => e.kind === "nota" && e.label.includes(note),
                  ).length,
                  1,
               );
               assert.equal(
                  state.chats.joao.filter(
                     (m) =>
                        m.text?.includes("Recado da moradora") &&
                        m.text.includes(note),
                  ).length,
                  1,
               );
               const sent = state.chats.fernanda.findLast(
                  (m) => m.dir === "out",
               );
               assert.equal(!!sent.audio, outcome === "recado por áudio");
            }
            const cases = JSON.stringify(state.cases);
            const staffCount = state.chats.joao.length;
            const residentCount = state.chats.fernanda.length;

            choose(next);

            assert.equal(
               state.bot.fernanda.step,
               {
                  nova: "desc",
                  minhas: "after_query",
                  outros: "outros",
                  encerrar: "closed",
               }[next],
            );
            assert.equal(JSON.stringify(state.cases), cases);
            assert.equal(state.chats.joao.length, staffCount);
            assert.equal(
               D.canChoose(state, "fernanda", confirmation, "continuar"),
               false,
            );
            assert.equal(
               D.canChoose(state, "fernanda", confirmation, "encerrar"),
               false,
            );
            if (next === "encerrar") {
               assert.equal(state.chats.fernanda.length, residentCount + 2);
               text("Oi");
               assert.equal(state.bot.fernanda.step, "start");
               assert.equal(JSON.stringify(state.cases), cases);
            }
         },
      );
   }
}
