export function calculatePackedColumn(theoreticalStages, input) {
  const actualStages = theoreticalStages * input.heightReserveFactor;
  const height = actualStages * input.hetp + input.packedReserveHeight;
  const availableTheoreticalStages = Math.max((height - input.packedReserveHeight) / input.hetp, 1);

  return {
    height,
    actualStages,
    availableTheoreticalStages
  };
}
