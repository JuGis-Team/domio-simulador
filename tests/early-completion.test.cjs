const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function setup(offset = 1) {
   const context = vm.createContext({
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
   const source = fs.readFileSync(path.join(__dirname, "../js/ui.js"), "utf8");
   vm.runInContext(
      source.replace(
         'document.addEventListener("DOMContentLoaded", init);',
         `
      window.testUi = {
         guide(state) { S = state; ui = { step: 3, tab: "joao" }; return todoNow({ todo: "orientação padrão" }); },
         nextDay(state) { return !!stepInfo(3, state).action; },
         microphone(state, who) {
            S = state;
            let delivered;
            const original = dispatch;
            dispatch = (action) => { delivered = action; D.reduce(S, action); };
            const nodes = new Map();
            const el = {
               dataset: {},
               querySelector(selector) {
                  if (!nodes.has(selector)) {
                     nodes.set(selector, { value: "", listeners: {}, addEventListener(event, callback) { this.listeners[event] = callback; } });
                  }
                  return nodes.get(selector);
               },
               addEventListener() {},
            };
            try {
               phoneShell(el, who);
               nodes.get("form").listeners.submit({ preventDefault() {} });
            } finally {
               dispatch = original;
            }
            return delivered;
         },
      };
   `,
      ),
      context,
   );
   const D = context.window.Domio;
   const state = D.initialState();
   const text = (value, who = "fernanda", type = "user_text") =>
      D.reduce(state, { type, who, text: value });
   const choose = (who, value) => {
      const message = state.chats[who].findLast((m) =>
         D.canChoose(state, who, m, value),
      );
      assert.ok(message, "Opção disponível: " + value);
      const option = (message.buttons || message.list.rows).find(
         (b) => b.id === value,
      );
      D.reduce(state, {
         type: "user_choice",
         who,
         msgId: message.id,
         value,
         label: option.label,
      });
      return message;
   };
   text("Oi");
   choose("fernanda", "nova");
   text("A tomada do jardim está quebrada");
   choose("fernanda", "fnomedia");
   choose("fernanda", "fopen");
   if (offset <= 1) {
      choose("joao", "prazo:128:" + offset);
   } else {
      choose("joao", "prazo:128:outro");
      text(offset + " dias", "joao");
      choose("joao", "pconf:128:" + offset);
   }
   return {
      D,
      state,
      text,
      choose,
      target: D.findCase(state, 128),
      ui: context.window.testUi,
   };
}

test("prazo encerra a interação e bloqueia atalhos até avançar o dia", () => {
   const { D, state, target, text, choose, ui } = setup();
   const confirmation = state.chats.joao.at(-1);
   assert.equal(confirmation.buttons, undefined);
   assert.match(
      confirmation.text,
      /Quando terminar, me avise por mensagem ou áudio/,
   );
   assert.doesNotMatch(
      confirmation.text,
      /roteiro|avance para o dia seguinte/i,
   );
   assert.equal(D.isWaitingForNextDay(state, target), true);
   assert.equal(ui.nextDay(state), true);
   assert.match(ui.guide(state), /Avançar para o dia seguinte/);
   text("tarefas", "joao");
   choose("joao", "task:128");
   assert.equal(state.chats.joao.at(-1).buttons, undefined);
   const old = { id: "atalho-antigo", buttons: D.TASK_BTNS(128) };
   state.chats.joao.push(old);
   const before = JSON.stringify(state);

   for (const value of ["concl:128", "duvida:128"]) {
      D.reduce(state, {
         type: "user_choice",
         who: "joao",
         msgId: old.id,
         value,
      });
   }

   assert.equal(JSON.stringify(state), before);
   D.reduce(state, { type: "next_day", num: 128 });
   choose("joao", "task:128");
   assert.equal(D.isWaitingForNextDay(state, target), false);
   choose("joao", "concl:128");
   assert.equal(state.bot.joao.pending.num, 128);
});

for (const type of ["user_text", "user_audio"]) {
   for (const offset of [0, 1, 5]) {
      test(
         "conclusão antecipada por " +
            type +
            " com prazo de " +
            offset +
            " dias",
         () => {
            const { D, state, target, text, choose, ui } = setup(offset);
            const day = D.dayStart(state.clock);
            const residentCount = state.chats.fernanda.length;

            text("Já concluí o reparo.", "joao", type);

            assert.equal(target.status, "andamento");
            assert.equal(state.chats.fernanda.length, residentCount);
            assert.doesNotMatch(
               state.chats.joao.at(-1).text,
               /roteiro|avance para o dia seguinte/i,
            );
            assert.equal(state.bot.joao.pending.early, true);
            assert.equal(ui.nextDay(state), false);
            assert.match(ui.guide(state), /Cancelar conclusão/);
            const confirmation = choose("joao", "cfin:128");
            assert.equal(target.status, "aguardando");
            assert.equal(D.dayStart(state.clock), day);
            assert.equal(target.doneNote, "Já concluí o reparo.");
            assert.equal(
               state.chats.fernanda
                  .slice(residentCount)
                  .filter((m) => m.text.includes("foi concluída")).length,
               1,
            );
            const before = JSON.stringify(state);
            D.reduce(state, {
               type: "user_choice",
               who: "joao",
               msgId: confirmation.id,
               value: "cfin:128",
            });
            assert.equal(JSON.stringify(state), before);
         },
      );
   }
}

for (const message of [
   "Ainda não terminei",
   "Não concluí o reparo",
   "Quando eu disser que terminei",
   "Se eu disser que concluí",
   "Talvez esteja concluído",
   "Já terminou?",
   "Concluí a tarefa #124",
   "Bom dia",
   "Vou concluir amanhã",
]) {
   test("não inicia conclusão antecipada para: " + message, () => {
      const { state, target, text } = setup();
      const before = JSON.stringify(target);
      const residentCount = state.chats.fernanda.length;

      text(message, "joao");

      assert.equal(state.bot.joao.pending, null);
      assert.equal(JSON.stringify(target), before);
      assert.equal(state.chats.fernanda.length, residentCount);
      assert.doesNotMatch(
         state.chats.joao.at(-1).text,
         /roteiro|avance para o dia seguinte/i,
      );
   });
}

test("cancelar conclusão antecipada preserva a tarefa e restaura o avanço de dia", () => {
   const { D, state, target, text, choose, ui } = setup();
   const before = JSON.stringify(target);
   const residentCount = state.chats.fernanda.length;
   text("Já terminei.", "joao");

   const confirmation = choose("joao", "ecancel:128");

   assert.equal(JSON.stringify(target), before);
   assert.equal(state.bot.joao.pending, null);
   assert.equal(state.chats.fernanda.length, residentCount);
   assert.doesNotMatch(
      state.chats.joao.at(-1).text,
      /roteiro|avance para o dia seguinte/i,
   );
   assert.equal(ui.nextDay(state), true);
   assert.equal(D.canChoose(state, "joao", confirmation, "cfin:128"), false);
});

test("microfone oferece áudio simulado que inicia a confirmação antecipada", () => {
   const { state, target, ui } = setup();

   const delivered = ui.microphone(state, "joao");

   assert.equal(delivered.type, "user_audio");
   assert.match(delivered.text, /Já concluí/);
   assert.equal(state.bot.joao.pending.early, true);
   assert.equal(target.status, "andamento");
   assert.equal(
      state.chats.joao.findLast((m) => m.dir === "out").audio.tr,
      delivered.text,
   );
});

test("outras tarefas continuam acessíveis e os atalhos históricos não são bloqueados", () => {
   const { D, state, text, choose } = setup();
   text("tarefas", "joao");

   choose("joao", "task:124");
   choose("joao", "concl:124");

   assert.equal(state.bot.joao.pending.num, 124);
   assert.equal(state.bot.joao.pending.early, undefined);
   assert.equal(D.findCase(state, 128).status, "andamento");
});

test("mensagem ao consultar outra tarefa não conclui a tarefa do roteiro", () => {
   const { state, target, text, choose } = setup();
   text("tarefas", "joao");
   choose("joao", "task:124");

   text("Já concluí o reparo.", "joao");

   assert.equal(target.status, "andamento");
   assert.equal(state.bot.joao.pending, null);
});
