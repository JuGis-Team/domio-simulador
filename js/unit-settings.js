/* Dômio · cadastro de unidades mantido apenas em memória. */
(function () {
   const D = window.Domio;
   const towers = ["A", "B"];
   const fields = {
      identificacao: {
         label: "Identificação da unidade",
         max: 20,
         required: true,
      },
      torre: { label: "Torre", required: true },
      andar: { label: "Andar", max: 30 },
   };
   // Usa somente apartamentos já citados, sem inferir o andar pela numeração.
   const names = [
      ...new Set([...D.initialState().cases.map((c) => c.apto), "84B"]),
   ];
   const initial = names.map((name, index) => ({
      id: "u" + (index + 1),
      identificacao: name,
      torre: name.slice(-1),
      andar: "",
   }));
   let units = [];
   let sequence = 0;
   let draft = null;
   let original = null;
   let errors = {};

   function normalize(values) {
      return Object.fromEntries(
         Object.keys(fields).map((key) => [
            key,
            typeof values?.[key] === "string" ? values[key].trim() : "",
         ]),
      );
   }

   function cancel() {
      draft = null;
      original = null;
      errors = {};
   }

   /** Cadastro independente das etapas da conversa, restaurado ao recomeçar a simulação. */
   D.unitSettings = {
      fields,
      towers,
      get units() {
         return units.map((unit) => ({ ...unit }));
      },
      get draft() {
         return draft;
      },
      get errors() {
         return errors;
      },
      begin(id = null) {
         const unit = id === null ? null : units.find((item) => item.id === id);
         if (id !== null && !unit) {
            return false;
         }
         draft = { id, ...normalize(unit) };
         original = normalize(unit);
         errors = {};
         return true;
      },
      update(key, value) {
         if (draft && Object.hasOwn(fields, key) && typeof value === "string") {
            draft[key] = value;
         }
      },
      dirty() {
         return (
            !!draft &&
            JSON.stringify(normalize(draft)) !== JSON.stringify(original)
         );
      },
      save() {
         if (!draft) {
            return false;
         }
         const values = normalize(draft);
         errors = {};
         for (const [key, field] of Object.entries(fields)) {
            if (field.required && !values[key]) {
               errors[key] = "Preencha " + field.label.toLowerCase() + ".";
            } else if (field.max && values[key].length > field.max) {
               errors[key] = "Use no máximo " + field.max + " caracteres.";
            }
         }
         if (values.torre && !towers.includes(values.torre)) {
            errors.torre = "Selecione uma torre válida.";
         }
         if (
            units.some(
               (unit) =>
                  unit.id !== draft.id &&
                  unit.torre === values.torre &&
                  unit.identificacao.toLocaleLowerCase("pt-BR") ===
                     values.identificacao.toLocaleLowerCase("pt-BR"),
            )
         ) {
            errors.identificacao =
               "Já existe uma unidade com essa identificação nesta torre.";
         }
         if (Object.keys(errors).length) {
            return false;
         }
         if (draft.id === null) {
            units.push({ id: "u" + ++sequence, ...values });
         } else {
            const index = units.findIndex((unit) => unit.id === draft.id);
            if (index === -1) {
               return false;
            }
            units[index] = { id: draft.id, ...values };
         }
         cancel();
         return true;
      },
      list(search = "", tower = "") {
         const query = search.trim().toLocaleLowerCase("pt-BR");
         return units
            .filter(
               (unit) =>
                  (!tower || unit.torre === tower) &&
                  unit.identificacao.toLocaleLowerCase("pt-BR").includes(query),
            )
            .sort(
               (a, b) =>
                  a.torre.localeCompare(b.torre) ||
                  a.identificacao.localeCompare(b.identificacao, "pt-BR", {
                     numeric: true,
                  }),
            )
            .map((unit) => ({ ...unit }));
      },
      cancel,
      reset() {
         units = initial.map((unit) => ({ ...unit }));
         sequence = initial.length;
         cancel();
      },
   };
   D.unitSettings.reset();
})();
