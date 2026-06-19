Finura.guard();

let analyticsScope = "all";
let breakdownChartInstance = null;
let analyticsTrendChartInstance = null;

const CATEGORY_COLORS = {
  Food: "#e2785b",
  Shopping: "#cda45e",
  Transportation: "#8fa3c4",
  Bills: "#5fcba8",
  Entertainment: "#b386d6",
  Education: "#6fa8e0",
  Healthcare: "#e0a86f",
  Other: "#7e8696",
};

function colorFor(category) {
  return CATEGORY_COLORS[category] || "#7e8696";
}

async function loadAnalytics() {
  await Promise.all([loadSummaryCards(), loadBreakdown(), loadAnalyticsTrend()]);
}

async function loadSummaryCards() {
  try {
    const [{ entries: incomeEntries }, { entries: expenseEntries }] = await Promise.all([
      Finura.get("/income"),
      Finura.get("/expenses"),
    ]);

    const inRange = (d) => {
      if (analyticsScope === "all") return true;
      const now = new Date();
      const dt = new Date(d);
      return dt.getFullYear() === now.getFullYear() && dt.getMonth() === now.getMonth();
    };

    const totalIncome = incomeEntries.filter((e) => inRange(e.date)).reduce((s, e) => s + e.amount, 0);
    const totalExpense = expenseEntries.filter((e) => inRange(e.date)).reduce((s, e) => s + e.amount, 0);
    const net = totalIncome - totalExpense;

    document.getElementById("anIncome").textContent = formatCurrency(totalIncome);
    document.getElementById("anExpense").textContent = formatCurrency(totalExpense);
    const netEl = document.getElementById("anNet");
    netEl.textContent = formatCurrency(net);
    netEl.className = "value " + (net >= 0 ? "mint" : "coral");

    const scopeLabel = analyticsScope === "all" ? "All time" : "This month";
    document.getElementById("anIncomeScope").textContent = scopeLabel;
    document.getElementById("anExpenseScope").textContent = scopeLabel;
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function loadBreakdown() {
  const meta = document.getElementById("breakdownMeta");
  meta.textContent = analyticsScope === "all" ? "By category · all time" : "By category · this month";
  try {
    const { breakdown } = await Finura.get(`/analytics/breakdown?scope=${analyticsScope}`);
    const ctx = document.getElementById("breakdownChart");
    const legend = document.getElementById("breakdownLegend");
    const tbody = document.getElementById("topCategoriesBody");

    if (!breakdown.length) {
      legend.innerHTML = `<div class="empty-state" style="padding:24px 0;">No expenses recorded yet.</div>`;
      tbody.innerHTML = `<tr><td colspan="3" class="empty-state">No expenses recorded yet.</td></tr>`;
      if (breakdownChartInstance) breakdownChartInstance.destroy();
      return;
    }

    const total = breakdown.reduce((s, b) => s + b.total, 0);

    if (breakdownChartInstance) breakdownChartInstance.destroy();
    breakdownChartInstance = new Chart(ctx, {
      type: "doughnut",
      data: {
        labels: breakdown.map((b) => b.category),
        datasets: [
          {
            data: breakdown.map((b) => b.total),
            backgroundColor: breakdown.map((b) => colorFor(b.category)),
            borderColor: "#161c27",
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        cutout: "68%",
        plugins: { legend: { display: false } },
      },
    });

    legend.innerHTML = breakdown
      .map(
        (b) => `
        <div class="legend-row">
          <span class="name"><span class="dot" style="background:${colorFor(b.category)}"></span>${b.category}</span>
          <span class="amt">${formatCurrency(b.total)}</span>
        </div>`
      )
      .join("");

    tbody.innerHTML = breakdown
      .map((b) => {
        const pct = total > 0 ? Math.round((b.total / total) * 100) : 0;
        return `
        <tr>
          <td><span class="chip" style="border-color:${colorFor(b.category)};color:${colorFor(b.category)};">${b.category}</span></td>
          <td>
            <div class="fill-rule" style="margin:0;"><span style="width:${pct}%;background:${colorFor(b.category)};"></span></div>
          </td>
          <td class="amt out" style="text-align:right">${formatCurrency(b.total)}</td>
        </tr>`;
      })
      .join("");
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function loadAnalyticsTrend() {
  try {
    const { labels, income, expense } = await Finura.get("/analytics/trend");
    const ctx = document.getElementById("analyticsTrendChart");
    if (analyticsTrendChartInstance) analyticsTrendChartInstance.destroy();

    analyticsTrendChartInstance = new Chart(ctx, {
      type: "bar",
      data: {
        labels,
        datasets: [
          { label: "Income", data: income, backgroundColor: "#5fcba8", borderRadius: 4 },
          { label: "Expenses", data: expense, backgroundColor: "#e2785b", borderRadius: 4 },
        ],
      },
      options: {
        responsive: true,
        plugins: {
          legend: { labels: { color: "#b7bdc9", font: { family: "Inter" } } },
        },
        scales: {
          x: { ticks: { color: "#7e8696" }, grid: { display: false } },
          y: { ticks: { color: "#7e8696" }, grid: { color: "#1f2630" } },
        },
      },
    });
  } catch (err) {
    showToast(err.message, "error");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  loadAnalytics();

  document.getElementById("scopeToggle").addEventListener("click", (e) => {
    const btn = e.target.closest(".seg-btn");
    if (!btn) return;
    document.querySelectorAll("#scopeToggle .seg-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    analyticsScope = btn.dataset.scope;
    loadSummaryCards();
    loadBreakdown();
  });
});
