const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function load(instant) {
   let now = Date.parse(instant);
   class ClockDate extends Date {
      constructor(...args) {
         super(...(args.length ? args : [now]));
      }
   }
   const context = vm.createContext({ window: {}, Date: ClockDate, Intl });
   for (const file of ["engine.js", "data.js"]) {
      const source = fs.readFileSync(
         path.join(__dirname, "../js", file),
         "utf8",
      );
      vm.runInContext(source, context, { filename: file });
   }
   return {
      D: context.window.Domio,
      setNow: (instant) => (now = Date.parse(instant)),
   };
}

for (const instant of [
   "2026-12-16T02:59:59Z",
   "2026-12-16T03:00:00Z",
   "2027-01-01T02:59:59Z",
   "2027-01-01T03:00:00Z",
]) {
   test("inicia às 08:40 no dia local do dispositivo: " + instant, () => {
      const local = new Date(instant);
      const expected = Date.UTC(
         local.getFullYear(),
         local.getMonth(),
         local.getDate(),
         8,
         40,
      );
      const { D } = load(instant);

      const state = D.initialState();

      assert.equal(state.clock, expected);
      assert.equal(D.fmtTime(state.clock), "08:40");
   });
}

for (const instant of ["2027-01-01T12:00:00Z", "2028-03-01T12:00:00Z"]) {
   test(
      "desloca todo o histórico preservando os intervalos: " + instant,
      () => {
         const { D: base } = load("2026-12-07T12:00:00Z");
         const { D } = load(instant);
         const original = base.initialState();
         const shifted = D.initialState();
         const offset = D.START - base.START;

         for (const previous of original.cases) {
            const current = D.findCase(shifted, previous.num);
            for (const field of [
               "createdAt",
               "prazo",
               "tookAt",
               "doneAt",
               "closedAt",
            ]) {
               if (previous[field] != null) {
                  assert.equal(current[field], previous[field] + offset, field);
               }
            }
            assert.equal(current.status, previous.status);
            assert.equal(
               D.isLate(shifted, current),
               base.isLate(original, previous),
            );
            previous.timeline.forEach((event, i) => {
               assert.equal(current.timeline[i].t, event.t + offset);
            });
         }
         for (const who of Object.keys(original.chats)) {
            original.chats[who].forEach((message, i) => {
               assert.equal(shifted.chats[who][i].t, message.t + offset);
            });
            if (original.lastUser[who] != null) {
               assert.equal(
                  shifted.lastUser[who],
                  original.lastUser[who] + offset,
               );
            }
         }
         for (const num of [124, 121, 126]) {
            const deadline = D.findCase(shifted, num).prazo;
            assert.ok(
               shifted.chats.joao.some((m) =>
                  m.text.includes("até " + D.fmtDayLong(deadline)),
               ),
            );
         }
         const lateDeadline = D.findCase(shifted, 124).prazo;
         assert.ok(
            shifted.chats.joao.some((m) =>
               m.text.includes(
                  "passou da previsão de " + D.fmtDayLong(lateDeadline),
               ),
            ),
         );
      },
   );
}

test("mantém a data da sessão ao recomeçar, mesmo após meia-noite", () => {
   const { D, setNow } = load("2026-12-31T23:00:00Z");
   const state = D.initialState();

   setNow("2027-01-02T12:00:00Z");
   const reset = D.reduce(state, { type: "reset" });

   assert.equal(reset.clock, D.START);
});

test("preserva avanço por ações e resumo das 08:00 na virada de ano", () => {
   const { D } = load("2026-12-31T12:00:00Z");
   const state = D.initialState();
   const initial = state.clock;
   const counts = Object.fromEntries(
      Object.entries(state.chats).map(([who, messages]) => [
         who,
         messages.length,
      ]),
   );

   D.reduce(state, { type: "user_text", who: "fernanda", text: "Oi" });
   assert.equal(state.clock, initial + D.MIN);
   D.reduce(state, { type: "next_day", num: 128 });

   assert.equal(state.clock, Date.UTC(2027, 0, 1, 10, 20));
   assert.equal(state.flow.waited, 128);
   for (const who of Object.keys(D.STAFF)) {
      const summary = state.chats[who].slice(counts[who]);
      assert.ok(summary.some((m) => m.t === Date.UTC(2027, 0, 1, 8)));
   }
});

for (const instant of ["2026-12-31T12:00:00Z", "2028-02-29T12:00:00Z"]) {
   test("percorre abertura, prazo, conclusão e confirmação: " + instant, () => {
      const { D } = load(instant);
      const state = D.initialState();
      const initial = state.clock;
      const text = (who, value) =>
         D.reduce(state, { type: "user_text", who, text: value });
      const choose = (who, value) => {
         const message = state.chats[who].findLast((m) =>
            D.canChoose(state, who, m, value),
         );
         assert.ok(message, "Opção disponível: " + value);
         const button = (message.buttons || message.list.rows).find(
            (b) => b.id === value,
         );
         D.reduce(state, {
            type: "user_choice",
            who,
            msgId: message.id,
            value,
            label: button.label,
         });
      };

      text("fernanda", "Oi");
      choose("fernanda", "nova");
      text("fernanda", "A tomada do jardim está quebrada");
      choose("fernanda", "fnomedia");
      choose("fernanda", "fopen");
      const current = D.findCase(state, 128);
      assert.equal(current.status, "atribuido");
      assert.equal(current.resp, "joao");
      assert.equal(D.dayStart(current.createdAt), D.dayStart(initial));
      choose("joao", "prazo:128:1");
      assert.equal(current.status, "andamento");
      assert.equal(current.prazo, D.endOfDay(initial + D.DAY));
      D.reduce(state, { type: "next_day", num: 128 });
      assert.equal(
         state.clock,
         D.dayStart(initial) + D.DAY + 10 * D.H + 20 * D.MIN,
      );
      choose("joao", "task:128");
      choose("joao", "concl:128");
      choose("joao", "snophoto:128");
      assert.equal(current.status, "aguardando");
      assert.equal(D.isLate(state, current), false);
      choose("fernanda", "sim:128");

      assert.equal(current.status, "fechado");
      assert.equal(D.dayStart(current.closedAt), D.dayStart(initial) + D.DAY);
      assert.equal(D.reduce(state, { type: "reset" }).clock, initial);
   });
}
