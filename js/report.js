const messagesContainer = document.getElementById("messages");
const summaryContainer = document.getElementById("summary");
const timelineContainer = document.getElementById("timeline");
const reportContainer = document.getElementById("report");

function createMessage(type, text) {
  return `<div class="message ${type}">${text}</div>`;
}

function formatNumber(value, digits = 3) {
  if (!Number.isFinite(value)) {
    return "-";
  }

  return new Intl.NumberFormat("ru-RU", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits
  }).format(value);
}

function renderMessages(result) {
  const items = [];

  if (result.errors.length) {
    messagesContainer.innerHTML = result.errors
      .map((error) => createMessage("error", error))
      .join("");
    return;
  }

  items.push(createMessage("success", "Расчет выполнен по упрощенной модели периодической ректификации."));

  for (const warning of result.warnings) {
    items.push(createMessage("warning", warning));
  }

  messagesContainer.innerHTML = items.join("");
}

function renderSummary(result) {
  if (result.errors.length) {
    summaryContainer.innerHTML = "";
    return;
  }

  const metrics = [
    {
      title: "Диаметр колонны",
      value: `${formatNumber(result.geometry.diameter, 3)} м`,
      note: `Площадь сечения ${formatNumber(result.geometry.area, 4)} м²`
    },
    {
      title: "Высота колонны",
      value: `${formatNumber(result.geometry.height, 3)} м`,
      note: `Теоретических ступеней ${formatNumber(result.performance.theoreticalStages, 2)}`
    },
    {
      title: "Площадь дефлегматора",
      value: `${formatNumber(result.condenser.area, 3)} м²`,
      note: `Тепловая нагрузка ${formatNumber(result.condenser.heatDuty, 0)} Вт`
    },
    {
      title: "Удержание 96.6%",
      value: result.batch.canReachTarget ? "Да" : "Нет",
      note: result.batch.canReachTarget
        ? `До шага ${result.batch.targetLossStep}`
        : "Недостаточно ступеней или флегмы"
    }
  ];

  summaryContainer.innerHTML = metrics
    .map((metric) => `
      <article class="metric-card">
        <h3>${metric.title}</h3>
        <strong>${metric.value}</strong>
        <span>${metric.note}</span>
      </article>
    `)
    .join("");
}

function renderTimeline(result) {
  if (result.errors.length) {
    timelineContainer.innerHTML = "";
    return;
  }

  const rows = result.batch.timeline
    .slice(0, 12)
    .map((point) => `
      <tr>
        <td>${point.step}</td>
        <td>${formatNumber(point.boilerAbv, 2)}</td>
        <td>${formatNumber(point.equilibriumAbv, 2)}</td>
        <td>${formatNumber(point.productAbv, 2)}</td>
        <td>${formatNumber(point.requiredStages, 2)}</td>
        <td>${formatNumber(point.remainingBoilerMass, 2)}</td>
      </tr>
    `)
    .join("");

  timelineContainer.innerHTML = `
    <table class="timeline-table">
      <thead>
        <tr>
          <th>Шаг</th>
          <th>Спирт в кубе, % об.</th>
          <th>Равновесный пар, % об.</th>
          <th>Продукт, % об.</th>
          <th>Требуемые ступени</th>
          <th>Остаток в кубе, кг</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function renderReport(result) {
  if (result.errors.length) {
    reportContainer.innerHTML = "";
    return;
  }

  reportContainer.innerHTML = `
    <section class="report-block">
      <h3>Краткое заключение</h3>
      <p>
        Калькулятор использует постоянную относительную летучесть и оценивает работу колонны
        как последовательность шагов по мере снижения спиртуозности в кубе.
      </p>
      <p>
        Текущий расчет показывает расчетный массовый расход пара ${formatNumber(result.performance.massFlow, 5)} кг/с
        и объемный расход ${formatNumber(result.performance.volumeFlow, 5)} м³/с.
      </p>
      <p>
        При флегмовом числе ${formatNumber(result.assumptions.refluxRatio, 1)} и целевом продукте
        ${formatNumber(result.assumptions.targetAbv, 1)}% об. режим ${result.batch.canReachTarget ? "может быть достигнут" : "не достигается"}
        в рамках принятой упрощенной модели.
      </p>
    </section>
  `;
}

export function renderResults(result) {
  renderMessages(result);
  renderSummary(result);
  renderTimeline(result);
  renderReport(result);
}
