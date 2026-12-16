/* Dômio · cadastro administrativo de profissionais, apenas em memória. */
(function () {
   const D = window.Domio;
   const fields = {
      nome: { label: "Nome do profissional", min: 2, max: 100, required: true },
      cargo: { label: "Cargo", min: 2, max: 60, required: true },
      whatsapp: { label: "WhatsApp", max: 25 },
      email: { label: "E-mail", max: 254 },
   };
   const initial = [
      { id: "joao", nome: "João", whatsapp: "", email: "" },
      { id: "marcos", nome: "Marcos", whatsapp: "", email: "" },
   ];
   let professionals = [];
   let sequence = 0;
   let draft = null;
   let original = null;
   let errors = {};

   function normalize(values) {
      const normalized = Object.fromEntries(
         Object.keys(fields).map((key) => [
            key,
            typeof values?.[key] === "string" ? values[key].trim() : "",
         ]),
      );
      if (normalized.whatsapp && /^\+?[\d\s().-]+$/.test(normalized.whatsapp)) {
         const digits = normalized.whatsapp.replace(/\D/g, "");
         normalized.whatsapp = /^\d{10,11}$/.test(digits)
            ? "55" + digits
            : digits;
      }
      return normalized;
   }

   function cancel() {
      draft = null;
      original = null;
      errors = {};
   }

   /** Preserva os identificadores e cargos usados no encaminhamento das solicitações. */
   D.staffSettings = {
      fields,
      get professionals() {
         return professionals.map((person) => ({ ...person }));
      },
      get draft() {
         return draft;
      },
      get errors() {
         return errors;
      },
      begin(id = null) {
         const person =
            id === null ? null : professionals.find((item) => item.id === id);
         if (id !== null && !person) {
            return false;
         }
         draft = { id, ...normalize(person) };
         original = normalize(person);
         errors = {};
         return true;
      },
      update(key, value) {
         if (key === "cargo" && draft && Object.hasOwn(D.STAFF, draft.id)) {
            return;
         }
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
         const index = professionals.findIndex((item) => item.id === draft.id);
         if (draft.id !== null && index < 0) {
            return false;
         }
         const values = normalize(draft);
         errors = {};
         for (const [key, field] of Object.entries(fields)) {
            if (field.required && !values[key]) {
               errors[key] = "Preencha " + field.label.toLowerCase() + ".";
            } else if (field.min && values[key].length < field.min) {
               errors[key] = "Use pelo menos " + field.min + " caracteres.";
            } else if (field.max && values[key].length > field.max) {
               errors[key] = "Use no máximo " + field.max + " caracteres.";
            }
         }
         if (values.whatsapp && !/^55\d{10,11}$/.test(values.whatsapp)) {
            errors.whatsapp =
               "Informe o DDD e um número com 10 ou 11 dígitos, com ou sem +55.";
         } else if (
            values.whatsapp &&
            professionals.some(
               (person) =>
                  person.id !== draft.id && person.whatsapp === values.whatsapp,
            )
         ) {
            errors.whatsapp =
               "Este WhatsApp já está cadastrado para outro profissional.";
         }
         if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
            errors.email = "Informe um e-mail válido.";
         }
         if (Object.keys(errors).length) {
            return false;
         }
         if (draft.id === null) {
            professionals.push({ id: "staff-" + ++sequence, ...values });
         } else {
            professionals[index] = { id: draft.id, ...values };
         }
         cancel();
         return true;
      },
      cancel,
      reset() {
         professionals = initial.map((person) => ({
            ...person,
            cargo: D.STAFF[person.id].label,
         }));
         sequence = 0;
         cancel();
      },
   };
   D.staffSettings.reset();
})();
