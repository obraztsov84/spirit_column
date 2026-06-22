import { calculatePackedColumn } from "./packed.js";
import { calculateTrayColumn } from "./tray.js";
import { simulateBatchProcess } from "./batch.js";
import { calculateCondenser } from "./condenser.js";

const DEFAULT_HEAT_TRANSFER = 500;

function toFraction(percent) {
  return percent / 100;
}

function toPercent(fraction) {
  return fraction * 100;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function calculateEquilibriumFraction(liquidFraction, relativeVolatility) {
  return (relativeVolatility * liquidFraction) /
    (1 + (relativeVolatility - 1) * liquidFraction);
}

function calculateRectifyingFraction(liquidFraction, distillateFraction, refluxRatio) {
  return (refluxRatio / (refluxRatio + 1)) * liquidFraction + distillateFraction / (refluxRatio + 1);
}

function calculateTheoreticalStages(bottomFraction, distillateFraction, relativeVolatility) {
  const safeBottom = clamp(bottomFraction, 0.0001, 0.9999);
  const safeDistillate = clamp(distillateFraction, 0.0001, 0.9999);
  const numerator = Math.log((safeDistillate / (1 - safeDistillate)) / (safeBottom / (1 - safeBottom)));
  const denominator = Math.log(relativeVolatility);

  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) {
    return Number.NaN;
  }

  return Math.max(numerator / denominator, 1);
}

function estimateOperatingStages(minimumStages, refluxRatio) {
  const refluxFactor = 1 + 2 / Math.sqrt(refluxRatio + 1);
  return minimumStages * refluxFactor;
}

function calculateFlows(power, latentHeat, vaporDensity) {
  const massFlow = power / latentHeat;
  const volumeFlow = massFlow / vaporDensity;

  return { massFlow, volumeFlow };
}

function calculateGeometry(volumeFlow, allowedVelocity) {
  const area = volumeFlow / allowedVelocity;
  const diameter = Math.sqrt((4 * area) / Math.PI);

  return { area, diameter };
}

function validateInput(input) {
  const errors = [];
  const positiveFields = [
    [input.power, "Мощность нагрева должна быть больше нуля."],
    [input.latentHeat, "Теплота парообразования должна быть больше нуля."],
    [input.vaporDensity, "Плотность пара должна быть больше нуля."],
    [input.liquidDensity, "Плотность жидкости должна быть больше нуля."],
    [input.allowedVelocity, "Допустимая скорость пара должна быть больше нуля."],
    [input.refluxRatio, "Флегмовое число должно быть больше нуля."],
    [input.relativeVolatility, "Относительная летучесть должна быть больше единицы."],
    [input.deltaTlm, "Перепад температур должен быть больше нуля."],
    [input.boilerMass, "Начальная масса куба должна быть больше нуля."],
    [input.productStepMass, "Шаг расчета должен быть больше нуля."],
    [input.heightReserveFactor, "Коэффициент запаса по высоте должен быть не меньше 1."]
  ];

  for (const [value, message] of positiveFields) {
    if (!Number.isFinite(value) || value <= 0) {
      errors.push(message);
    }
  }

  if (input.relativeVolatility <= 1) {
    errors.push("Относительная летучесть должна быть больше 1 для разделения смеси.");
  }

  if (input.heightReserveFactor < 1) {
    errors.push("Коэффициент запаса по высоте должен быть не меньше 1.");
  }

  if (input.initialAbv <= 0 || input.initialAbv >= 100) {
    errors.push("Начальная спиртуозность должна быть в пределах от 0 до 100% об.");
  }

  if (input.targetAbv <= 0 || input.targetAbv >= 100) {
    errors.push("Целевая спиртуозность должна быть в пределах от 0 до 100% об.");
  }

  if (input.productStepMass >= input.boilerMass) {
    errors.push("Шаг расчета по массе должен быть меньше массы жидкости в кубе.");
  }

  if (input.columnType === "packed") {
    if (input.hetp <= 0) {
      errors.push("Для насадочной колонны HETP должен быть больше нуля.");
    }
  }

  if (input.columnType === "tray") {
    if (input.trayEfficiency <= 0 || input.trayEfficiency > 1) {
      errors.push("КПД тарелки должен быть в диапазоне от 0 до 1.");
    }

    if (input.traySpacing <= 0) {
      errors.push("Шаг тарелок должен быть больше нуля.");
    }
  }

  return errors;
}

function collectWarnings(input, result) {
  const warnings = [];

  if (input.targetAbv > 96.6) {
    warnings.push("Для системы этанол-вода в обычной ректификации 96.6% об. является практическим пределом.");
  }

  if (result.performance.theoreticalStages > 40) {
    warnings.push("Требуемое число ступеней велико; проверьте модель летучести и реальность выбранного режима.");
  }

  if (!result.batch.canReachTarget) {
    warnings.push("При текущем флегмовом числе и числе ступеней удерживать целевую крепость по всему циклу не удается.");
  }

  if (result.geometry.diameter < 0.03) {
    warnings.push("Расчетный диаметр очень мал; проверьте корректность мощности, плотности пара и допустимой скорости.");
  }

  return warnings;
}

export function calculateColumn(input) {
  const errors = validateInput(input);

  if (errors.length) {
    return {
      errors,
      warnings: [],
      geometry: {},
      condenser: {},
      performance: {},
      batch: { timeline: [] },
      assumptions: {}
    };
  }

  const initialFraction = toFraction(input.initialAbv);
  const targetFraction = toFraction(input.targetAbv);
  const equilibriumFraction = calculateEquilibriumFraction(initialFraction, input.relativeVolatility);
  const productFraction = clamp(
    Math.min(targetFraction, calculateRectifyingFraction(equilibriumFraction, targetFraction, input.refluxRatio)),
    0,
    0.999
  );
  const minimumStages = calculateTheoreticalStages(initialFraction, targetFraction, input.relativeVolatility);
  const theoreticalStages = estimateOperatingStages(minimumStages, input.refluxRatio);
  const performance = {
    ...calculateFlows(input.power, input.latentHeat, input.vaporDensity),
    equilibriumAbv: toPercent(equilibriumFraction),
    productAbv: toPercent(productFraction),
    minimumStages,
    theoreticalStages
  };
  const geometry = {
    ...calculateGeometry(performance.volumeFlow, input.allowedVelocity)
  };
  const columnModel = input.columnType === "packed"
    ? calculatePackedColumn(theoreticalStages, input)
    : calculateTrayColumn(theoreticalStages, input);
  geometry.height = columnModel.height;
  geometry.actualStages = columnModel.actualStages;
  const condenser = calculateCondenser({
    power: input.power,
    refluxRatio: input.refluxRatio,
    deltaTlm: input.deltaTlm,
    heatTransferCoefficient: DEFAULT_HEAT_TRANSFER
  });
  const batch = simulateBatchProcess({
    boilerMass: input.boilerMass,
    stepMass: input.productStepMass,
    initialFraction,
    targetFraction,
    relativeVolatility: input.relativeVolatility,
    refluxRatio: input.refluxRatio,
    availableStages: columnModel.availableTheoreticalStages
  });

  const result = {
    errors: [],
    warnings: [],
    geometry,
    condenser,
    performance,
    batch,
    assumptions: {
      refluxRatio: input.refluxRatio,
      targetAbv: input.targetAbv,
      relativeVolatility: input.relativeVolatility,
      heatTransferCoefficient: DEFAULT_HEAT_TRANSFER
    }
  };

  result.warnings = collectWarnings(input, result);

  return result;
}
