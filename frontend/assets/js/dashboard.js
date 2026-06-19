Finura.guard();

async function loadDashboard() {
  const user = Finura.getUser();
  document.getElementById("firstName").textContent = (user?.fullName || "there").split(" ")[0];
  document.getElementById("dateLabel").textContent = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  await Promise.all([loadSummary(), loadTrend(), loadBudgetSnapshot(), loadRecentActivity()]);
}

async function loadSummary() {
  try {
    const s = await Finura.get("/analytics/summary");
    document.getElementById("statBalance").textContent = formatCurrency(s.totalBalance);
    document.getElementById("statIncome").textContent = formatCurrency(s.monthlyIncome);
    document.getElementById("statExpense").textContent = formatCurrency(s.monthlyExpense);

    const savingsEl = document.getElementById("statSavings");
    savingsEl.textContent = formatCurrency(s.savings);
    savingsEl.className = "value " + (s.savings >= 0 ? "mint" : "coral");

    document.getElementById("statUtil").textContent = `${s.budgetUtilization}%`;
    const bar = document.querySelector("#statUtilBar > span");
    bar.style.width = `${Math.min(100, s.budgetUtilization)}%`;
    const wrap = document.getElementById("statUtilBar");
    wrap.classList.remove("danger", "safe");
    wrap.classList.add(s.budgetUtilization > 90 ? "danger" : "safe");
  } catch (err) {
    showToast(err.message, "error");
  }
}

let trendChartInstance = null;

async function loadTrend() {
  try {
    const { labels, income, expense } = await Finura.get("/analytics/trend");
    const ctx = document.getElementById("trendChart");
    if (trendChartInstance) trendChartInstance.destroy();

    trendChartInstance = new Chart(ctx, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Income",
            data: income,
            borderColor: "#5fcba8",
            backgroundColor: "rgba(95,203,168,0.12)",
            tension: 0.35,
            fill: true,
            pointRadius: 3,
          },
          {
            label: "Expenses",
            data: expense,
            borderColor: "#e2785b",
            backgroundColor: "rgba(226,120,91,0.10)",
            tension: 0.35,
            fill: true,
            pointRadius: 3,
          },
        ],
      },
      options: {
        responsive: true,
        plugins: {
          legend: { labels: { color: "#b7bdc9", font: { family: "Inter" } } },
        },
        scales: {
          x: { ticks: { color: "#7e8696" }, grid: { color: "#1f2630" } },
          y: { ticks: { color: "#7e8696" }, grid: { color: "#1f2630" } },
        },
      },
    });
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function loadBudgetSnapshot() {
  const container = document.getElementById("budgetSnapshot");
  try {
    const { budgets } = await Finura.get(`/budgets?month=${currentMonthStr()}`);
    if (!budgets.length) {
      container.innerHTML = `<div class="empty-state"><div class="glyph">—</div>No budgets set for this month yet.<br><a href="budgets.html" class="btn btn-ghost btn-sm" style="margin-top:14px;display:inline-flex;">Create one</a></div>`;
      return;
    }
    container.innerHTML = budgets
      .slice(0, 5)
      .map(
        (b) => `
        <div style="margin-bottom:16px;">
          <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px;">
            <span>${b.category}</span>
            <span class="text-mono" style="color:var(--text-mid)">${formatCurrency(b.spent)} / ${formatCurrency(b.limit)}</span>
          </div>
          <div class="fill-rule ${b.utilization > 90 ? "danger" : "safe"}"><span style="width:${Math.min(100, b.utilization)}%"></span></div>
        </div>`
      )
      .join("");
  } catch (err) {
    container.innerHTML = `<div class="empty-state">Could not load budgets.</div>`;
  }
}

async function loadRecentActivity() {
  const tbody = document.getElementById("recentBody");
  try {
    const [{ entries: incomeEntries }, { entries: expenseEntries }] = await Promise.all([
      Finura.get("/income"),
      Finura.get("/expenses"),
    ]);

    const combined = [
      ...incomeEntries.map((e) => ({ ...e, type: "income", label: e.source })),
      ...expenseEntries.map((e) => ({ ...e, type: "expense", label: e.description || e.category })),
    ]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 8);

    document.getElementById("recentMeta").textContent = `${combined.length} most recent`;

    if (!combined.length) {
      tbody.innerHTML = `<tr><td colspan="4" class="empty-state">No transactions yet. Add your first income or expense.</td></tr>`;
      return;
    }

    tbody.innerHTML = combined
      .map(
        (t) => `
        <tr>
          <td>${formatDate(t.date)}</td>
          <td>${t.label || "—"}</td>
          <td><span class="chip">${t.category}</span></td>
          <td class="amt ${t.type === "income" ? "in" : "out"}" style="text-align:right">
            ${t.type === "income" ? "+" : "−"} ${formatCurrency(t.amount)}
          </td>
        </tr>`
      )
      .join("");
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="4" class="empty-state">Could not load recent activity.</td></tr>`;
  }
}

document.addEventListener("DOMContentLoaded", loadDashboard);
