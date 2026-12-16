/* Dômio · dados do condomínio mantidos apenas nesta abertura da página. */
(function () {
   const D = window.Domio;
   const initial = {
      ...D.CONDO,
      uf: "SP",
      cep: "",
      logradouro: "",
      numero: "",
      bairro: "",
   };
   const ufs =
      "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(
         " ",
      );
   const fields = {
      nome: { label: "Nome do condomínio", min: 3, max: 100, required: true },
      cep: { label: "CEP", max: 9 },
      cidade: { label: "Cidade", min: 2, max: 100, required: true },
      uf: { label: "UF", required: true },
      bairro: { label: "Bairro", max: 100 },
      logradouro: { label: "Logradouro", max: 150 },
      numero: { label: "Número", max: 20 },
   };
   let draft = null;
   let errors = {};

   function normalize(values) {
      const normalized = {};
      for (const key of Object.keys(fields)) {
         normalized[key] =
            typeof values?.[key] === "string" ? values[key].trim() : "";
      }
      normalized.cep = normalized.cep.replace(/^(\d{5})-?(\d{3})$/, "$1$2");
      return normalized;
   }

   function validate(values) {
      const normalized = normalize(values);
      const invalid = {};
      for (const [key, field] of Object.entries(fields)) {
         const value = normalized[key];
         if (!value && field.required) {
            invalid[key] = "Preencha " + field.label.toLowerCase() + ".";
         } else if (value && field.min && value.length < field.min) {
            invalid[key] = "Use pelo menos " + field.min + " caracteres.";
         } else if (field.max && value.length > field.max) {
            invalid[key] = "Use no máximo " + field.max + " caracteres.";
         }
      }
      if (normalized.uf && !ufs.includes(normalized.uf)) {
         invalid.uf = "Selecione uma UF válida.";
      }
      if (normalized.cep && !/^\d{8}$/.test(normalized.cep)) {
         invalid.cep = "Informe um CEP com oito dígitos.";
      }
      return { values: normalized, errors: invalid };
   }

   function cancel() {
      draft = null;
      errors = {};
   }

   /** Estado de edição independente das cópias usadas para rever as conversas. */
   D.condoSettings = {
      fields,
      ufs,
      get draft() {
         return draft;
      },
      get errors() {
         return errors;
      },
      begin() {
         draft = normalize(D.CONDO);
         errors = {};
      },
      update(key, value) {
         if (
            draft &&
            Object.prototype.hasOwnProperty.call(fields, key) &&
            typeof value === "string"
         ) {
            draft[key] = value;
         }
      },
      dirty() {
         return (
            !!draft &&
            JSON.stringify(normalize(draft)) !==
               JSON.stringify(normalize(D.CONDO))
         );
      },
      validate,
      save() {
         if (!draft) {
            return false;
         }
         const result = validate(draft);
         errors = result.errors;
         if (Object.keys(errors).length) {
            return false;
         }
         D.CONDO = { ...D.CONDO, ...result.values };
         cancel();
         return true;
      },
      cancel,
      reset() {
         D.CONDO = { ...initial };
         cancel();
      },
      formatCep(value) {
         return String(value).replace(/^(\d{5})(\d{3})$/, "$1-$2");
      },
   };
   D.condoSettings.reset();
})();
