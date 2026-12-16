const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function setup() {
   const elements = [];
   const events = [];
   const listeners = {};
   let focused = null;
   function element(tag = "div") {
      const attributes = {};
      const handlers = {};
      const classes = new Set();
      const node = {
         tag,
         children: [],
         dataset: {},
         style: {},
         classList: {
            toggle(key, enabled) {
               if (enabled) {
                  classes.add(key);
               } else {
                  classes.delete(key);
               }
            },
            contains: (key) => classes.has(key),
         },
         setAttribute(key, value) {
            attributes[key] = value;
         },
         getAttribute: (key) => attributes[key],
         hasAttribute: (key) => key in attributes,
         removeAttribute(key) {
            delete attributes[key];
         },
         addEventListener(key, callback) {
            handlers[key] = callback;
         },
         fire(key, extra = {}) {
            const event = {
               key: "",
               target: node,
               preventDefault() {},
               stopPropagation() {},
               ...extra,
            };
            handlers[key]?.(event);
         },
         append(child) {
            node.children.push(child);
            child.parentElement = node;
         },
         remove() {
            node.parentElement.children = node.parentElement.children.filter(
               (child) => child !== node,
            );
         },
         contains(child) {
            return (
               child === node ||
               node.children.some((item) => item.contains(child))
            );
         },
         focus() {
            focused = node;
         },
         scrollIntoView() {},
         getBoundingClientRect: () => ({
            top: 100,
            bottom: 140,
            left: 20,
            width: 200,
         }),
      };
      elements.push(node);
      return node;
   }
   const body = element();
   const wrapper = element();
   body.append(wrapper);
   const native = element("select");
   native.id = "condo-uf";
   native.name = "uf";
   native.required = true;
   native.labels = [element("label")];
   native.value = "SP";
   native.options = [
      ["", "Selecione"],
      ["SP", "São Paulo"],
      ["RJ", "Rio de Janeiro"],
      ["MG", "Minas Gerais"],
   ].map(([value, textContent]) => ({
      value,
      textContent,
      get selected() {
         return native.value === value;
      },
   }));
   Object.defineProperty(native, "selectedIndex", {
      get: () =>
         native.options.findIndex((item) => item.value === native.value),
   });
   native.dispatchEvent = (event) =>
      events.push({
         type: event.type,
         bubbles: event.bubbles,
         value: native.value,
      });
   wrapper.append(native);
   const root = {
      querySelectorAll: () => (native.dataset.enhanced ? [] : [native]),
   };
   const document = {
      body,
      createElement: element,
      getElementById: (id) => elements.find((item) => item.id === id),
      addEventListener(key, callback) {
         listeners[key] = callback;
      },
   };
   const context = vm.createContext({
      window: {
         Domio: {},
         innerHeight: 700,
         innerWidth: 390,
         addEventListener() {},
      },
      document,
      Event: class {
         constructor(type, options) {
            this.type = type;
            Object.assign(this, options);
         }
      },
   });
   vm.runInContext(
      fs.readFileSync(path.join(__dirname, "../js/panel-select.js"), "utf8"),
      context,
   );
   const api = context.window.Domio.panelSelect;
   api.mount(root);
   const button = wrapper.children.at(-1);
   return {
      api,
      root,
      native,
      button,
      events,
      body,
      listeners,
      focused: () => focused,
      key: (key) => button.fire("keydown", { key }),
      list: () =>
         body.children.find(
            (child) => child.getAttribute("role") === "listbox",
         ),
   };
}

test("abre a lista do DS com seleção atual e relações ARIA", () => {
   const { button, native, list } = setup();

   button.fire("click");

   assert.equal(native.hidden, true);
   assert.equal(button.id, "condo-uf");
   assert.equal(button.getAttribute("aria-required"), "true");
   assert.equal(button.getAttribute("aria-expanded"), "true");
   assert.equal(list().className, "p-select-list");
   assert.equal(list().children[1].getAttribute("aria-selected"), "true");
   assert.equal(
      button.getAttribute("aria-activedescendant"),
      list().children[1].id,
   );
});

test("setas alteram apenas a opção ativa; Enter confirma e emite change uma vez", () => {
   const { key, native, events, focused, button, list } = setup();
   key("ArrowDown");

   key("ArrowDown");

   assert.equal(native.value, "SP");
   assert.equal(events.length, 0);
   key("Enter");
   assert.equal(native.value, "RJ");
   assert.deepEqual(events, [{ type: "change", bubbles: true, value: "RJ" }]);
   assert.equal(focused(), button);
   assert.equal(list(), undefined);
});

for (const keyName of ["Escape", "Tab"]) {
   test(keyName + " fecha sem confirmar a opção ativa", () => {
      const { key, native, list, events, button } = setup();
      key("ArrowDown");
      key("ArrowDown");

      key(keyName);

      assert.equal(native.value, "SP");
      assert.equal(events.length, 0);
      assert.equal(list(), undefined);
      assert.equal(button.getAttribute("aria-expanded"), "false");
      assert.equal(button.getAttribute("aria-activedescendant"), undefined);
   });
}

test("Home, End, espaço e busca por digitação funcionam", () => {
   const { key, native, button, list } = setup();
   key("End");
   assert.equal(
      button.getAttribute("aria-activedescendant"),
      list().children[3].id,
   );
   key("Home");
   assert.equal(
      button.getAttribute("aria-activedescendant"),
      list().children[0].id,
   );
   key("r");
   key(" ");
   assert.equal(native.value, "RJ");
});

test("clique em opção confirma e permite limpar o filtro pela primeira opção", () => {
   const { button, list, native, events } = setup();
   button.fire("click");

   list().children[0].fire("click");

   assert.equal(native.value, "");
   assert.equal(events.length, 1);
   button.fire("click");
   list().children[0].fire("click");
   assert.equal(events.length, 1);
});

test("clique externo, mudança de foco e nova renderização fecham a lista", () => {
   const { button, list, listeners, api, root, body } = setup();
   button.fire("click");
   listeners.pointerdown({ target: body });
   assert.equal(list(), undefined);
   button.fire("click");
   listeners.focusin({ target: body });
   assert.equal(list(), undefined);
   button.fire("click");

   api.mount(root);

   assert.equal(list(), undefined);
});
