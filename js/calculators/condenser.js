export function calculateCondenser({ power, refluxRatio, deltaTlm, heatTransferCoefficient }) {
  const heatDuty = (refluxRatio / (refluxRatio + 1)) * power;
  const area = heatDuty / (heatTransferCoefficient * deltaTlm);

  return {
    heatDuty,
    area,
    heatTransferCoefficient
  };
}
