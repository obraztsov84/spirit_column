import { collectFormData, toggleColumnFields } from "./ui.js";
import { calculateColumn } from "./calculators/common.js";
import { renderResults } from "./report.js";

const form = document.getElementById("calculatorForm");
const columnTypeField = document.getElementById("columnType");

columnTypeField.addEventListener("change", () => {
  toggleColumnFields(columnTypeField.value);
});

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const input = collectFormData(form);
  const result = calculateColumn(input);

  renderResults(result);
});

toggleColumnFields(columnTypeField.value);
form.requestSubmit();
