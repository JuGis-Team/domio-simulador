/* Dômio · campos reutilizáveis dos formulários do painel. */
(function () {
   const D = window.Domio;

   /** Renderiza campos com rótulo, controle nativo e erro associado por ARIA. */
   D.createPanelFields = function ({ esc }) {
      function field({
         id,
         name,
         label,
         value = "",
         required = false,
         max,
         error,
         options,
         placeholder = "Selecione",
         type = "text",
         inputmode,
         autocomplete,
         dataAttribute,
         optional = true,
      }) {
         const errorId = /^(condo|unit|resident)-/.test(id)
            ? id.replace(/^(condo|unit|resident)-/, "$1-error-")
            : id + "-error";
         const attributes =
            ' id="' +
            esc(id) +
            '"' +
            (name ? ' name="' + esc(name) + '"' : "") +
            (required ? " required" : "") +
            (dataAttribute ? " " + dataAttribute : "") +
            (error
               ? ' aria-invalid="true" aria-describedby="' + esc(errorId) + '"'
               : "");
         let control;
         if (options) {
            control =
               '<div class="p-select"><select' +
               attributes +
               '><option value="">' +
               esc(placeholder) +
               "</option>" +
               options
                  .map(
                     ([optionValue, optionLabel]) =>
                        '<option value="' +
                        esc(optionValue) +
                        '"' +
                        (String(value) === String(optionValue)
                           ? " selected"
                           : "") +
                        ">" +
                        esc(optionLabel) +
                        "</option>",
                  )
                  .join("") +
               '</select><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></div>';
         } else {
            control =
               '<input type="' +
               esc(type) +
               '"' +
               attributes +
               (max ? ' maxlength="' + max + '"' : "") +
               (inputmode ? ' inputmode="' + esc(inputmode) + '"' : "") +
               (autocomplete
                  ? ' autocomplete="' + esc(autocomplete) + '"'
                  : "") +
               ' value="' +
               esc(value) +
               '">';
         }
         return (
            '<div class="p-field"><label for="' +
            esc(id) +
            '">' +
            esc(label) +
            (required
               ? ' <span aria-hidden="true">*</span>'
               : optional
                 ? " <small>(opcional)</small>"
                 : "") +
            "</label>" +
            control +
            (error
               ? '<p class="p-field-error" id="' +
                 esc(errorId) +
                 '">' +
                 esc(error) +
                 "</p>"
               : "") +
            "</div>"
         );
      }
      return { field };
   };
})();
