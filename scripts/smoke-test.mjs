import { calculateColumn } from "../js/calculators/common.js";

const result = calculateColumn({
  columnType: "packed",
  power: 3000,
  latentHeat: 840000,
  vaporDensity: 1.6,
  liquidDensity: 920,
  allowedVelocity: 1.2,
  refluxRatio: 3,
  relativeVolatility: 2.4,
  deltaTlm: 25,
  boilerMass: 40,
  initialAbv: 35,
  targetAbv: 96.6,
  productStepMass: 0.25,
  heightReserveFactor: 1.15,
  hetp: 0.25,
  packedReserveHeight: 0.4,
  trayEfficiency: 0.65,
  traySpacing: 0.2,
  trayTopReserve: 0.3,
  trayBottomReserve: 0.5
});

if (result.errors.length) {
  console.error(result.errors);
  process.exit(1);
}

console.log(JSON.stringify({
  diameter: result.geometry.diameter,
  height: result.geometry.height,
  condenserArea: result.condenser.area,
  canReachTarget: result.batch.canReachTarget,
  targetLossStep: result.batch.targetLossStep,
  firstStep: result.batch.timeline[0]
}, null, 2));
