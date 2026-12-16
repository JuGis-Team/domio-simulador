/* Dômio · perfil de acesso mantido apenas em memória. */
(function () {
   const initial = {
      nome: "Ricardo",
      email: "gestao@domio.test",
      whatsapp: "",
   };
   const fields = {
      nome: { label: "Nome", required: true, min: 2, max: 100 },
      email: { label: "E-mail", required: true, max: 254 },
      whatsapp: { label: "WhatsApp", max: 25 },
   };
   let values;
   let draft = null;
   let errors = {};
   let passwordDraft = null;
   let passwordErrors = {};
   function reset() {
      values = { ...initial };
      draft = null;
      errors = {};
      passwordDraft = null;
      passwordErrors = {};
   }
   window.Domio.profileSettings = {
      fields,
      get values() {
         return { ...values };
      },
      get draft() {
         return draft;
      },
      get errors() {
         return errors;
      },
      get passwordDraft() {
         return passwordDraft;
      },
      get passwordErrors() {
         return passwordErrors;
      },
      begin() {
         draft = { ...values };
         errors = {};
      },
      update(key, value) {
         if (draft && Object.hasOwn(fields, key) && typeof value === "string")
            draft[key] = value;
      },
      dirty() {
         return (
            !!draft &&
            Object.keys(fields).some((key) => draft[key].trim() !== values[key])
         );
      },
      save() {
         if (!draft) return false;
         const next = Object.fromEntries(
            Object.keys(fields).map((key) => [key, draft[key].trim()]),
         );
         errors = {};
         for (const [key, field] of Object.entries(fields)) {
            if (field.required && !next[key])
               errors[key] = "Preencha " + field.label.toLowerCase() + ".";
            else if (next[key].length < (field.min || 0))
               errors[key] = "Use pelo menos " + field.min + " caracteres.";
            else if (next[key].length > field.max)
               errors[key] = "Use no máximo " + field.max + " caracteres.";
         }
         if (next.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next.email))
            errors.email = "Informe um e-mail válido.";
         if (next.whatsapp && !/^\+?[\d\s().-]+$/.test(next.whatsapp))
            errors.whatsapp = "Informe um WhatsApp válido.";
         if (Object.keys(errors).length) return false;
         values = next;
         draft = null;
         return true;
      },
      cancel() {
         draft = null;
         errors = {};
      },
      beginPassword() {
         passwordDraft = { atual: "", nova: "", confirmacao: "" };
         passwordErrors = {};
      },
      updatePassword(key, value) {
         if (
            passwordDraft &&
            Object.hasOwn(passwordDraft, key) &&
            typeof value === "string"
         )
            passwordDraft[key] = value;
      },
      savePassword() {
         if (!passwordDraft) return false;
         passwordErrors = {};
         if (!passwordDraft.atual)
            passwordErrors.atual = "Informe a senha atual.";
         if (passwordDraft.nova.length < 8)
            passwordErrors.nova = "Use pelo menos 8 caracteres.";
         if (passwordDraft.confirmacao !== passwordDraft.nova)
            passwordErrors.confirmacao = "As senhas não coincidem.";
         if (Object.keys(passwordErrors).length) return false;
         passwordDraft = null;
         return true;
      },
      cancelPassword() {
         passwordDraft = null;
         passwordErrors = {};
      },
      reset,
   };
   reset();
})();
