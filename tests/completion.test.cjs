const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function setup() {
   const context = vm.createContext({
      Event,
      window: {},
      document: { addEventListener() {} },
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
   // Expõe somente no ambiente de teste as funções privadas de renderização,
   // sem iniciar a interface ou alterar os scripts entregues ao navegador.
   const uiSource = fs.readFileSync(
      path.join(__dirname, "../js/ui.js"),
      "utf8",
   );
   vm.runInContext(
      uiSource.replace(
         'document.addEventListener("DOMContentLoaded", init);',
         'window.testUi = { shell(el, who) { phoneShell(el, who); }, guide(state, tab = "joao", step = 4) { S = state; ui = { step, tab }; return todoNow({ todo: "orientação padrão" }); }, suggestion(state, who, step = 4) { S = state; ui = { step, tab: who }; return suggestionFor(who); }, audio(step) { return AUDIO[step]; }, message(state, m) { S = state; return msgHtml(m, null, false, false, "joao"); } };',
      ),
      context,
   );
   const D = context.window.Domio;
   const state = D.initialState();
   const target = D.findCase(state, 124);
   target.owner = "fernanda";
   target.live = true;
   state.flow.waited = target.num;
   const message = (value, who = "joao") =>
      state.chats[who].findLast(
         (m) =>
            (m.buttons || m.list?.rows || []).some((b) => b.id === value) &&
            D.canChoose(state, who, m, value),
      );
   const choose = (value, who = "joao") => {
      const m = message(value, who);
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
   const send = (text, type = "user_text", who = "joao") =>
      D.reduce(state, {
         type,
         who,
         text,
         photo: "pronto",
      });
   return {
      D,
      state,
      target,
      choose,
      message,
      send,
      ui: context.window.testUi,
   };
}

for (const mode of ["sem registro", "texto", "áudio", "foto"]) {
   test(
      "conclui a tarefa (" + mode + ") e avisa a moradora uma única vez",
      () => {
         const { D, state, target, choose, send } = setup();
         const before = state.chats.fernanda.length;
         choose("concl:124");

         if (mode === "sem registro") {
            choose("snophoto:124");
         } else {
            choose(mode === "foto" ? "sphoto:124" : "snote:124");
            send(
               "Troquei o ralo.",
               mode === "foto"
                  ? "user_photo"
                  : mode === "áudio"
                    ? "user_audio"
                    : "user_text",
            );
            choose("cfin:124");
         }

         assert.equal(target.status, "aguardando");
         assert.equal(state.bot.joao.pending, null);
         assert.equal(state.bot.joao.awaitPhoto, null);
         assert.equal(
            target.timeline.filter((e) => e.kind === "concluido").length,
            1,
         );
         const notifications = state.chats.fernanda.slice(before);
         assert.equal(
            notifications.filter((m) => m.text.includes("foi concluída pela"))
               .length,
            1,
         );
         assert.equal(
            notifications.filter((m) =>
               m.buttons?.some((b) => b.id === "sim:124"),
            ).length,
            1,
         );
         if (["texto", "áudio"].includes(mode)) {
            assert.equal(target.doneNote, "Troquei o ralo.");
            assert.equal(target.donePhoto, undefined);
         }
         if (mode === "foto") {
            assert.equal(target.donePhoto, "pronto");
         }
         assert.equal(D.isLate(state, target), false);
      },
   );
}

test("invalida botões duplicados e preserva botões usados no histórico", () => {
   const { D, state, target, choose, send, message, ui } = setup();
   const old = message("concl:124");
   send("tarefas");
   choose("task:124");

   const current = choose("concl:124");
   assert.equal(D.canChoose(state, "joao", old, "concl:124"), false);
   choose("snophoto:124");
   const before = JSON.stringify(state);
   for (const m of [old, current]) {
      D.reduce(state, {
         type: "user_choice",
         who: "joao",
         msgId: m.id,
         value: "concl:124",
      });
   }

   assert.equal(JSON.stringify(state), before);
   assert.equal(target.status, "aguardando");
   assert.ok(state.chats.joao.includes(old));
   assert.match(ui.message(state, old), /disabled/);
   assert.match(ui.message(state, current), /chosen/);
});

test("bloqueia confirmação duplicada e opções forjadas", () => {
   const { D, state, choose, send, message } = setup();
   const initial = message("concl:124");
   const original = JSON.stringify(state);

   D.reduce(state, {
      type: "user_choice",
      who: "joao",
      msgId: initial.id,
      value: "cfin:124",
   });
   assert.equal(JSON.stringify(state), original);
   choose("concl:124");
   choose("snote:124");
   send("Ralo substituído.");
   const confirmation = choose("cfin:124");
   const finished = JSON.stringify(state);
   D.reduce(state, {
      type: "user_choice",
      who: "joao",
      msgId: confirmation.id,
      value: "cfin:124",
   });

   assert.equal(JSON.stringify(state), finished);
});

for (const change of ["responsável", "status", "pendência"]) {
   test("rejeita confirmação incompatível com " + change, () => {
      const { D, state, target, choose, send, message } = setup();
      choose("concl:124");
      send("Consertei o ralo.");
      const confirmation = message("cfin:124");
      if (change === "responsável") {
         target.resp = "marcos";
      }
      if (change === "status") {
         target.status = "fechado";
      }
      if (change === "pendência") {
         state.bot.joao.pending.num = 121;
      }
      const before = JSON.stringify(state);

      D.reduce(state, {
         type: "user_choice",
         who: "joao",
         msgId: confirmation.id,
         value: "cfin:124",
      });

      assert.equal(JSON.stringify(state), before);
      assert.equal(D.canChoose(state, "joao", confirmation, "cfin:124"), false);
   });
}

test("substitui a confirmação ao acrescentar outro registro", () => {
   const { D, state, choose, send, message } = setup();
   choose("concl:124");
   send("Limpei o ralo.");
   const previous = message("cfin:124");

   send("Também troquei a tampa.");

   assert.equal(D.canChoose(state, "joao", previous, "cfin:124"), false);
   choose("cfin:124");
   assert.equal(
      D.findCase(state, 124).doneNote,
      "Limpei o ralo. Também troquei a tampa.",
   );
});

test("troca de tarefa limpa foto e rascunho sem transferir registros", () => {
   const { D, state, choose, send, message } = setup();
   choose("concl:124");
   choose("sphoto:124");
   const controls = state.chats.joao.findLast((m) =>
      m.buttons?.some((b) => b.id === "sphoto:124"),
   );

   send("tarefas");
   choose("task:121");

   assert.equal(state.bot.joao.awaitPhoto, null);
   assert.equal(state.bot.joao.pending, null);
   assert.equal(D.canChoose(state, "joao", controls, "snophoto:124"), false);
   assert.ok(message("concl:121"));
   choose("concl:121");
   send("Lâmpada trocada.");
   choose("cfin:121");
   assert.equal(D.findCase(state, 121).doneNote, "Lâmpada trocada.");
   assert.equal(D.findCase(state, 124).status, "andamento");
   assert.equal(D.findCase(state, 124).doneNote, undefined);
});

test("mantém acesso às outras tarefas abertas depois de concluir", () => {
   const { D, state, choose, send, message } = setup();
   choose("concl:124");
   choose("snophoto:124");

   send("tarefas");

   assert.equal(message("task:124"), undefined);
   for (const num of [121, 126]) {
      assert.ok(message("task:" + num));
   }
   choose("task:121");
   assert.ok(message("concl:121"));
   assert.equal(D.findCase(state, 124).status, "aguardando");
});

test("guia acompanha escolha, escrita, confirmação, foto e registros adicionais", () => {
   const { state, choose, send, ui } = setup();
   choose("concl:124");
   assert.match(ui.guide(state), /Só concluir/);

   choose("snote:124");
   assert.match(ui.guide(state), /Escreva o que foi feito.*microfone/);
   send("Ralo trocado.");
   assert.match(ui.guide(state), /Concluir agora.*Adicionar mais/);
   choose("cmore:124");
   assert.match(ui.guide(state), /Adicione uma foto.*áudio/);
   send("Tampa trocada.");
   choose("cfin:124");
   send("tarefas");
   choose("task:121");
   choose("concl:121");
   choose("sphoto:121");

   assert.match(ui.guide(state), /Escolha a foto.*#121/);
   assert.doesNotMatch(ui.guide(state), /#124/);
});

test("permite atender novamente uma tarefa reaberta sem reativar a conclusão anterior", () => {
   const { D, state, target, choose, send, message } = setup();
   const old = choose("concl:124");
   choose("snophoto:124");

   choose("nao:124", "fernanda");
   assert.equal(target.status, "reaberto");
   assert.equal(D.canChoose(state, "joao", old, "concl:124"), false);
   send("tarefas");
   choose("task:124");
   choose("prazo:124:0");
   D.reduce(state, { type: "next_day", num: 124 });
   choose("task:124");
   choose("concl:124");
   choose("snophoto:124");

   assert.equal(target.status, "aguardando");
   assert.equal(
      target.timeline.filter((e) => e.kind === "concluido").length,
      2,
   );
   assert.equal(message("concl:124"), undefined);
});

for (const mode of ["texto", "áudio"]) {
   test("oferece exemplo e encaminha resposta da moradora por " + mode, () => {
      const { state, target, choose, send, ui } = setup();
      choose("duvida:124");
      send("O vazamento é no teto ou no chão?");
      const example =
         mode === "áudio"
            ? ui.audio("reply")
            : ui.suggestion(state, "fernanda");
      const before = state.chats.joao.length;
      assert.equal(state.bot.fernanda.step, "reply");
      assert.equal(target.waiting, true);
      assert.ok(example);
      for (const step of [3, 4]) {
         assert.equal(ui.suggestion(state, "fernanda", step), example);
         assert.match(
            ui.guide(state, "fernanda", step),
            /exemplo.*microfone.*áudio simulado/,
         );
      }

      send(example, mode === "áudio" ? "user_audio" : "user_text", "fernanda");

      const reply = state.chats.fernanda.findLast((m) => m.dir === "out");
      assert.equal(reply.audio?.tr || reply.text, example);
      assert.equal(!!reply.audio, mode === "áudio");
      assert.equal(target.waiting, false);
      assert.equal(state.bot.fernanda.step, "idle");
      assert.ok(
         state.chats.joao
            .slice(before)
            .some((m) => m.text.includes(example) && m.text.includes("#124")),
      );
      assert.ok(
         target.timeline.some(
            (e) => e.kind === "resposta" && e.label.includes(example),
         ),
      );
      assert.equal(ui.suggestion(state, "fernanda"), null);
   });
}

test("volta à tarefa sem enviar dúvida e permite concluir ou perguntar novamente", () => {
   const { D, state, target, choose, message, ui } = setup();
   const before = JSON.stringify(target);
   const residentMessages = state.chats.fernanda.length;
   choose("duvida:124");
   for (const step of [3, 4]) {
      assert.match(ui.guide(state, "joao", step), /Voltar à tarefa/);
   }

   const cancel = choose("dcancel:124");

   assert.equal(state.bot.joao.askDuvida, null);
   assert.equal(JSON.stringify(target), before);
   assert.equal(state.chats.fernanda.length, residentMessages);
   assert.ok(message("concl:124"));
   assert.ok(message("duvida:124"));
   assert.match(ui.message(state, cancel), /Voltar à tarefa/);
   assert.match(ui.message(state, cancel), /disabled/);
   choose("duvida:124");
   assert.equal(state.bot.joao.askDuvida, 124);
   assert.equal(D.canChoose(state, "joao", cancel, "dcancel:124"), false);
});

test("voltar de uma dúvida enviada não cancela uma nova pergunta", () => {
   const { D, state, choose, send, message } = setup();
   choose("duvida:124");
   const old = message("dcancel:124");
   send("Onde fica o vazamento?");
   send("É no teto.", "user_text", "fernanda");
   choose("duvida:124");
   const before = JSON.stringify(state);

   D.reduce(state, {
      type: "user_choice",
      who: "joao",
      msgId: old.id,
      value: "dcancel:124",
   });

   assert.equal(JSON.stringify(state), before);
   assert.equal(D.canChoose(state, "joao", old, "dcancel:124"), false);
   assert.ok(message("dcancel:124"));
});

test("troca de tarefa invalida o botão de voltar da dúvida anterior", () => {
   const { D, state, choose, send, message } = setup();
   choose("duvida:124");
   const old = message("dcancel:124");

   send("tarefas");
   choose("task:121");
   send("tarefas");
   choose("task:124");
   choose("duvida:124");

   assert.equal(D.canChoose(state, "joao", old, "dcancel:124"), false);
   assert.ok(message("dcancel:124"));
});

test("sugere pergunta de texto ao zelador e remove o exemplo ao cancelar ou enviar", () => {
   const { state, choose, send, ui } = setup();
   choose("duvida:124");
   const example = ui.suggestion(state, "joao", 3);
   assert.ok(example);
   assert.match(example, /É no teto ou no chão/);
   assert.match(ui.guide(state, "joao", 3), /Tab.*→.*exemplo de texto/);

   choose("dcancel:124");
   assert.equal(ui.suggestion(state, "joao", 3), null);
   choose("duvida:124");
   send(example);

   assert.equal(state.bot.joao.askDuvida, null);
   assert.equal(ui.suggestion(state, "joao", 3), null);
   assert.ok(state.chats.fernanda.some((m) => m.text.includes(example)));
});

test("sugere descrição do serviço apenas ao escrever ou adicionar registros", () => {
   const { state, target, choose, send, ui } = setup();
   choose("concl:124");
   assert.equal(ui.suggestion(state, "joao"), null);
   choose("snote:124");
   const example = ui.suggestion(state, "joao");
   assert.ok(example);
   assert.match(ui.guide(state), /Tab.*→.*exemplo.*microfone/);

   send(example);
   assert.equal(ui.suggestion(state, "joao"), null);
   choose("cmore:124");
   assert.equal(ui.suggestion(state, "joao"), example);
   send("Também testei o reparo.");
   choose("cfin:124");

   assert.equal(target.doneNote, example + " Também testei o reparo.");
   assert.equal(ui.suggestion(state, "joao"), null);
});

test("oferece exemplo de local e prazo mesmo fora da etapa principal", () => {
   const { state, choose, ui } = setup();
   state.bot.fernanda.step = "onde";
   assert.equal(
      ui.suggestion(state, "fernanda"),
      "Na garagem, perto da vaga 32",
   );

   choose("prazo:125:outro", "marcos");

   assert.equal(ui.suggestion(state, "marcos", 4), "5 dias");
   assert.equal(ui.suggestion(state, "joao", 4), null);
});

test("identifica o botão de sugestão pela seta e mantém os dois atalhos", () => {
   const { ui } = setup();
   const nodes = new Map();
   const el = {
      dataset: { sug: "Mensagem de exemplo" },
      classList: { add() {} },
      querySelector(selector) {
         if (!nodes.has(selector)) {
            nodes.set(selector, {
               value: "",
               hidden: true,
               listeners: {},
               addEventListener(event, callback) {
                  this.listeners[event] = callback;
               },
               dispatchEvent(event) {
                  this.listeners[event.type]?.(event);
               },
               focus() {},
               setSelectionRange() {},
            });
         }
         return nodes.get(selector);
      },
      addEventListener() {},
   };
   ui.shell(el, "joao");
   const input = nodes.get("input");
   const button = el.querySelector("[data-accept]");
   assert.match(el.innerHTML, /data-accept[^>]*>→<\/button>/);

   input.listeners.input();
   assert.equal(button.hidden, false);
   for (const key of ["Tab", "ArrowRight"]) {
      input.value = "";
      let prevented = false;
      input.listeners.keydown({
         key,
         preventDefault() {
            prevented = true;
         },
      });
      assert.equal(prevented, true);
      assert.equal(input.value, "Mensagem de exemplo");
      assert.equal(button.hidden, true);
   }
   input.value = "Texto próprio";
   input.listeners.input();
   assert.equal(button.hidden, true);
   el.dataset.sug = "";
   input.value = "";
   input.listeners.input();
   assert.equal(button.hidden, true);
});
