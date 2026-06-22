export function calculateTrayColumn(theoreticalStages, input) {
  const actualStages = theoreticalStages / input.trayEfficiency;
  const height = actualStages * input.traySpacing * input.heightReserveFactor + input.trayTopReserve + input.trayBottomReserve;
  const availableTheoreticalStages = Math.max(
    ((height - input.trayTopReserve - input.trayBottomReserve) / input.traySpacing) * input.trayEfficiency,
    1
  );

  return {
    height,
    actualStages,
    availableTheoreticalStages
  };
}
