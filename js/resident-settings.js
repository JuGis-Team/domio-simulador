/* Dômio · cadastro de moradores e vínculo com unidades, apenas em memória. */
(function () {
   const D = window.Domio;
   const fields = {
      nome: { label: "Nome do morador", min: 2, max: 100, required: true },
      unidadeId: { label: "Unidade", required: true },
      tipo: { label: "Tipo de morador", required: true },
      whatsapp: { label: "WhatsApp", max: 25 },
      email: { label: "E-mail", max: 254 },
   };
   const types = { proprietario: "Proprietário", inquilino: "Inquilino" };
   const initialUnitId = D.unitSettings.units.find(
      (unit) => unit.identificacao === "84B" && unit.torre === "B",
   ).id;
   let residents = [];
   let sequence = 1;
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
      // Aceita DDD + número, com ou sem +55. A validação de formato não verifica a conta.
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

   function unitFor(id) {
      const resident = residents.find((item) => item.id === id);
      return (
         D.unitSettings.units.find((unit) => unit.id === resident?.unidadeId) ||
         null
      );
   }

   /** Cadastro independente do roteiro: identificadores de moradores e unidades permanecem estáveis. */
   D.residentSettings = {
      fields,
      types,
      unitFor,
      get residents() {
         return residents.map((resident) => ({ ...resident }));
      },
      get draft() {
         return draft;
      },
      get errors() {
         return errors;
      },
      begin(id = null) {
         const resident =
            id === null ? null : residents.find((item) => item.id === id);
         if (id !== null && !resident) {
            return false;
         }
         draft = { id, ...normalize(resident || { tipo: "proprietario" }) };
         original = normalize(draft);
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
            } else if (
               field.min &&
               values[key] &&
               values[key].length < field.min
            ) {
               errors[key] = "Use pelo menos " + field.min + " caracteres.";
            } else if (field.max && values[key].length > field.max) {
               errors[key] = "Use no máximo " + field.max + " caracteres.";
            }
         }
         if (
            values.unidadeId &&
            !D.unitSettings.units.some((unit) => unit.id === values.unidadeId)
         ) {
            errors.unidadeId = "Selecione uma unidade cadastrada.";
         }
         if (values.tipo && !Object.hasOwn(types, values.tipo)) {
            errors.tipo = "Selecione um tipo de morador válido.";
         }
         if (values.whatsapp && !/^55\d{10,11}$/.test(values.whatsapp)) {
            errors.whatsapp =
               "Informe o DDD e um número com 10 ou 11 dígitos, com ou sem +55.";
         } else if (
            values.whatsapp &&
            residents.some(
               (resident) =>
                  resident.id !== draft.id &&
                  resident.whatsapp === values.whatsapp,
            )
         ) {
            errors.whatsapp =
               "Este WhatsApp já está cadastrado para outro morador.";
         }
         if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
            errors.email = "Informe um e-mail válido.";
         }
         if (Object.keys(errors).length) {
            return false;
         }
         if (draft.id === null) {
            residents.push({ id: "r" + ++sequence, ...values });
         } else {
            const index = residents.findIndex(
               (resident) => resident.id === draft.id,
            );
            if (index === -1) {
               return false;
            }
            residents[index] = { id: draft.id, ...values };
         }
         cancel();
         return true;
      },
      list(search = "", tower = "") {
         const query = search.trim().toLocaleLowerCase("pt-BR");
         const digits = query.replace(/\D/g, "");
         return residents
            .filter((resident) => {
               const unit = unitFor(resident.id);
               const text = [
                  resident.nome,
                  resident.email,
                  unit?.identificacao,
                  unit ? "Torre " + unit.torre : "",
               ]
                  .join(" ")
                  .toLocaleLowerCase("pt-BR");
               return (
                  (!tower || unit?.torre === tower) &&
                  (text.includes(query) ||
                     (digits &&
                        /^[+\d\s().-]+$/.test(query) &&
                        resident.whatsapp.includes(digits)))
               );
            })
            .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
            .map((resident) => ({ ...resident }));
      },
      formatWhatsapp(value) {
         return String(value).replace(
            /^55(\d{2})(\d{4,5})(\d{4})$/,
            "+55 ($1) $2-$3",
         );
      },
      cancel,
      reset() {
         residents = [
            {
               id: "fernanda",
               nome: "Fernanda",
               unidadeId: initialUnitId,
               tipo: "proprietario",
               whatsapp: "",
               email: "",
            },
         ];
         sequence = 1;
         cancel();
      },
   };
   D.residentSettings.reset();
})();
