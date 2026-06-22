const packedFields = document.getElementById("packedFields");
const trayFields = document.getElementById("trayFields");

const numberFields = [
  "power",
  "latentHeat",
  "vaporDensity",
  "liquidDensity",
  "allowedVelocity",
  "refluxRatio",
  "relativeVolatility",
  "deltaTlm",
  "boilerMass",
  "initialAbv",
  "targetAbv",
  "productStepMass",
  "heightReserveFactor",
  "hetp",
  "packedReserveHeight",
  "trayEfficiency",
  "traySpacing",
  "trayTopReserve",
  "trayBottomReserve"
];

export function toggleColumnFields(columnType) {
  const isPacked = columnType === "packed";

  packedFields.classList.toggle("is-hidden", !isPacked);
  trayFields.classList.toggle("is-hidden", isPacked);
}

export function collectFormData(form) {
  const raw = Object.fromEntries(new FormData(form).entries());
  const data = { columnType: raw.columnType };

  for (const field of numberFields) {
    data[field] = Number(raw[field]);
  }

  return data;
}
