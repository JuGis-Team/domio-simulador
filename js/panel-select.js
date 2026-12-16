/* Dômio · seleção acessível com lista de opções no DS Domus. */
(function () {
   const D = window.Domio;
   let opened = null;
   let listening = false;

   function close() {
      if (!opened) {
         return;
      }
      opened.button.setAttribute("aria-expanded", "false");
      opened.button.removeAttribute("aria-activedescendant");
      opened.list.remove();
      opened = null;
   }

   function position() {
      if (!opened) {
         return;
      }
      const rect = opened.button.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom - 12;
      const above = spaceBelow < 160 && rect.top > spaceBelow;
      const available = Math.max(80, (above ? rect.top : spaceBelow) - 8);
      Object.assign(opened.list.style, {
         left:
            Math.max(
               8,
               Math.min(rect.left, window.innerWidth - rect.width - 8),
            ) + "px",
         width: Math.min(rect.width, window.innerWidth - 16) + "px",
         maxHeight: Math.min(available, 280) + "px",
         top: above ? "auto" : rect.bottom + 6 + "px",
         bottom: above ? window.innerHeight - rect.top + 6 + "px" : "auto",
      });
   }

   function highlight(index) {
      if (!opened) {
         return;
      }
      opened.index = Math.max(0, Math.min(index, opened.options.length - 1));
      opened.options.forEach((option, i) =>
         option.classList.toggle("is-active", i === opened.index),
      );
      const active = opened.options[opened.index];
      opened.button.setAttribute("aria-activedescendant", active.id);
      active.scrollIntoView({ block: "nearest" });
   }

   function choose(index) {
      const current = opened;
      if (!current) {
         return;
      }
      const option = current.native.options[index];
      if (!option || option.disabled) {
         return;
      }
      const changed = current.native.value !== option.value;
      current.native.value = option.value;
      current.value.textContent = option.textContent;
      current.button.classList.toggle("is-placeholder", option.value === "");
      close();
      if (changed) {
         current.native.dispatchEvent(new Event("change", { bubbles: true }));
      }
      // Filtros podem redesenhar o painel ao receber change.
      document
         .getElementById(current.button.id)
         ?.focus({ preventScroll: true });
   }

   function open(native, button, value) {
      close();
      const list = document.createElement("div");
      list.id = button.id + "-options";
      list.className = "p-select-list";
      list.setAttribute("role", "listbox");
      list.setAttribute("aria-labelledby", button.id + "-label");
      const options = Array.from(native.options).map((source, index) => {
         const option = document.createElement("div");
         option.id = list.id + "-" + index;
         option.className = "p-select-option";
         option.setAttribute("role", "option");
         option.setAttribute("aria-selected", String(source.selected));
         option.setAttribute("aria-disabled", String(source.disabled));
         option.textContent = source.textContent;
         option.addEventListener("pointerdown", (e) => e.preventDefault());
         option.addEventListener("click", () => choose(index));
         option.addEventListener("pointermove", () => {
            if (!source.disabled) {
               highlight(index);
            }
         });
         list.append(option);
         return option;
      });
      if (!options.length) {
         return;
      }
      opened = {
         native,
         button,
         value,
         list,
         options,
         index: Math.max(0, native.selectedIndex),
         search: "",
         typedAt: 0,
      };
      document.body.append(list);
      button.setAttribute("aria-expanded", "true");
      position();
      highlight(opened.index);
   }

   function move(direction) {
      let index = opened.index;
      do {
         index += direction;
      } while (
         index >= 0 &&
         index < opened.options.length &&
         opened.native.options[index].disabled
      );
      if (index >= 0 && index < opened.options.length) {
         highlight(index);
      }
   }

   function keydown(e, native, button, value) {
      if (e.ctrlKey || e.metaKey) {
         return;
      }
      if (e.key === "Tab") {
         close();
         return;
      }
      if (e.key === "Escape") {
         if (opened?.button === button) {
            e.preventDefault();
            e.stopPropagation();
            close();
         }
         return;
      }
      if (
         ["ArrowDown", "ArrowUp", "Home", "End", "Enter", " "].includes(e.key)
      ) {
         e.preventDefault();
         e.stopPropagation();
         if (opened?.button !== button) {
            open(native, button, value);
            if (e.key === "Home") {
               highlight(0);
            }
            if (e.key === "End") {
               highlight(native.options.length - 1);
            }
         } else if (e.key === "Enter" || e.key === " ") {
            choose(opened.index);
         } else if (e.key === "Home") {
            highlight(0);
         } else if (e.key === "End") {
            highlight(native.options.length - 1);
         } else {
            move(e.key === "ArrowDown" ? 1 : -1);
         }
         return;
      }
      if (e.key.length === 1 && !e.altKey) {
         e.preventDefault();
         e.stopPropagation();
         if (opened?.button !== button) {
            open(native, button, value);
         }
         const now = Date.now();
         const normalize = (text) =>
            text
               .normalize("NFD")
               .replace(/[\u0300-\u036f]/g, "")
               .toLowerCase();
         opened.search =
            now - opened.typedAt > 600 ? e.key : opened.search + e.key;
         opened.typedAt = now;
         const index = Array.from(native.options).findIndex(
            (option) =>
               !option.disabled &&
               normalize(option.textContent).startsWith(
                  normalize(opened.search),
               ),
         );
         if (index >= 0) {
            highlight(index);
         }
      }
   }

   /** Melhora os selects renderizados sem alterar name, value ou os eventos dos cadastros. */
   D.panelSelect = {
      close,
      mount(root) {
         if (!root.querySelectorAll) {
            return;
         }
         close();
         if (!listening) {
            document.addEventListener("pointerdown", (e) => {
               if (
                  opened &&
                  !opened.button.contains(e.target) &&
                  !opened.list.contains(e.target)
               ) {
                  close();
               }
            });
            document.addEventListener("focusin", (e) => {
               if (opened && e.target !== opened.button) {
                  close();
               }
            });
            window.addEventListener("resize", position);
            document.addEventListener(
               "scroll",
               (e) => {
                  if (opened && !opened.list.contains(e.target)) {
                     position();
                  }
               },
               true,
            );
            listening = true;
         }
         root
            .querySelectorAll(".p-select select:not([data-enhanced])")
            .forEach((native) => {
               const id = native.id;
               const label = native.labels[0];
               const button = document.createElement("button");
               button.type = "button";
               button.id = id;
               button.className = "p-select-trigger";
               button.disabled = native.disabled;
               button.setAttribute("role", "combobox");
               button.setAttribute("aria-haspopup", "listbox");
               button.setAttribute("aria-expanded", "false");
               button.setAttribute("aria-controls", id + "-options");
               if (label) {
                  label.id = id + "-label";
               }
               button.setAttribute(
                  "aria-labelledby",
                  id + "-label " + id + "-value",
               );
               ["aria-invalid", "aria-describedby"].forEach((attribute) => {
                  if (native.hasAttribute(attribute)) {
                     button.setAttribute(
                        attribute,
                        native.getAttribute(attribute),
                     );
                  }
               });
               if (native.required) {
                  button.setAttribute("aria-required", "true");
               }
               const value = document.createElement("span");
               value.id = id + "-value";
               value.textContent =
                  native.options[native.selectedIndex]?.textContent ||
                  "Selecione";
               button.append(value);
               button.classList.toggle("is-placeholder", native.value === "");
               native.id = id + "-native";
               native.hidden = true;
               native.tabIndex = -1;
               native.setAttribute("aria-hidden", "true");
               native.dataset.enhanced = "true";
               native.parentElement.append(button);
               button.addEventListener("click", () => {
                  if (opened?.button === button) {
                     close();
                  } else {
                     open(native, button, value);
                  }
               });
               button.addEventListener("keydown", (e) =>
                  keydown(e, native, button, value),
               );
            });
      },
   };
})();
