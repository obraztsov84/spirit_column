function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function toPercent(fraction) {
  return fraction * 100;
}

function equilibriumFraction(liquidFraction, relativeVolatility) {
  return (relativeVolatility * liquidFraction) /
    (1 + (relativeVolatility - 1) * liquidFraction);
}

function requiredStages(bottomFraction, distillateFraction, relativeVolatility) {
  const safeBottom = clamp(bottomFraction, 0.0001, 0.9999);
  const safeDistillate = clamp(distillateFraction, 0.0001, 0.9999);
  const numerator = Math.log((safeDistillate / (1 - safeDistillate)) / (safeBottom / (1 - safeBottom)));
  const denominator = Math.log(relativeVolatility);

  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) {
    return Number.POSITIVE_INFINITY;
  }

  return Math.max(numerator / denominator, 1);
}

function achievableProductFraction(equilibriumTopFraction, refluxRatio) {
  const enrichmentFactor = 1 + 0.12 * Math.log(refluxRatio + 1);
  return clamp(equilibriumTopFraction * enrichmentFactor, 0, 0.999);
}

export function simulateBatchProcess({
  boilerMass,
  stepMass,
  initialFraction,
  targetFraction,
  relativeVolatility,
  refluxRatio,
  availableStages
}) {
  let remainingBoilerMass = boilerMass;
  let ethanolMass = boilerMass * initialFraction;
  let step = 0;
  let targetLossStep = 0;
  let canReachTarget = false;
  const timeline = [];

  while (remainingBoilerMass > stepMass && step < 200) {
    step += 1;

    const boilerFraction = clamp(ethanolMass / remainingBoilerMass, 0.0001, 0.9999);
    const equilibriumTopFraction = equilibriumFraction(boilerFraction, relativeVolatility);
    const productFraction = achievableProductFraction(equilibriumTopFraction, refluxRatio);
    const required = requiredStages(boilerFraction, targetFraction, relativeVolatility);
    const meetsTarget = productFraction >= targetFraction && required <= availableStages;

    if (meetsTarget) {
      canReachTarget = true;
      targetLossStep = step;
    }

    timeline.push({
      step,
      boilerAbv: toPercent(boilerFraction),
      equilibriumAbv: toPercent(equilibriumTopFraction),
      productAbv: toPercent(productFraction),
      requiredStages: required,
      remainingBoilerMass,
      meetsTarget
    });

    const distillateFraction = clamp(productFraction, 0.05, 0.999);
    const removedMass = Math.min(stepMass, remainingBoilerMass * 0.12);

    remainingBoilerMass -= removedMass;
    ethanolMass = Math.max(ethanolMass - removedMass * distillateFraction, 0.0001);
  }

  return {
    canReachTarget,
    targetLossStep,
    timeline
  };
}
