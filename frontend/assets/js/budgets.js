Finura.guard();

let selectedMonth = currentMonthStr();

function renderBudgetCard(b) {
  const danger = b.utilization > 90;
  return `
    <div class="card stat-card">
      <div class="label">
        <span>${b.category}</span>
        <button class="icon-btn" data-delete="${b._id}" title="Delete budget" style="width:24px;height:24px;">🗑</button>
      </div>
      <div class="value ${danger ? "coral" : "gold"}">${b.utilization}%</div>
      <div class="fill-rule ${danger ? "danger" : "safe"}"><span style="width:${Math.min(100, b.utilization)}%"></span></div>
      <div class="delta">${formatCurrency(b.spent)} spent of ${formatCurrency(b.limit)}</div>
    </div>`;
}

async function loadBudgets() {
  const grid = document.getElementById("budgetGrid");
  grid.innerHTML = `<div class="page-loader">Loading budgets…</div>`;
  try {
    const { budgets } = await Finura.get(`/budgets?month=${selectedMonth}`);
    if (!budgets.length) {
      grid.style.gridTemplateColumns = "1fr";
      grid.innerHTML = `<div class="card empty-state"><div class="glyph">+</div>No budgets for ${selectedMonth} yet.<br><button class="btn btn-gold btn-sm" id="emptyAddBudget" style="margin-top:14px;">Create your first budget</button></div>`;
      document.getElementById("emptyAddBudget").addEventListener("click", () => openBudgetModal());
      return;
    }
    grid.style.gridTemplateColumns = "repeat(3,1fr)";
    grid.innerHTML = budgets.map(renderBudgetCard).join("");
  } catch (err) {
    grid.innerHTML = `<div class="card empty-state">Could not load budgets. ${err.message}</div>`;
  }
}

function openBudgetModal() {
  document.getElementById("budgetForm").reset();
  document.getElementById("budMonth").value = selectedMonth;
  document.getElementById("budgetModalOverlay").classList.add("open");
}

function closeBudgetModal() {
  document.getElementById("budgetModalOverlay").classList.remove("open");
}

async function handleBudgetSubmit(e) {
  e.preventDefault();
  const payload = {
    category: document.getElementById("budCategory").value,
    limit: parseFloat(document.getElementById("budLimit").value),
    month: document.getElementById("budMonth").value,
  };
  const btn = document.getElementById("saveBudgetBtn");
  btn.disabled = true;
  try {
    await Finura.post("/budgets", payload);
    showToast("Budget created", "success");
    closeBudgetModal();
    if (payload.month === selectedMonth) loadBudgets();
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    btn.disabled = false;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const picker = document.getElementById("monthPicker");
  picker.value = selectedMonth;
  picker.addEventListener("change", () => {
    selectedMonth = picker.value;
    loadBudgets();
  });

  loadBudgets();

  document.getElementById("openAddBudget").addEventListener("click", () => openBudgetModal());
  document.getElementById("closeBudgetModal").addEventListener("click", closeBudgetModal);
  document.getElementById("cancelBudgetModal").addEventListener("click", closeBudgetModal);
  document.getElementById("budgetForm").addEventListener("submit", handleBudgetSubmit);
  document.getElementById("budgetModalOverlay").addEventListener("click", (e) => {
    if (e.target.id === "budgetModalOverlay") closeBudgetModal();
  });

  document.getElementById("budgetGrid").addEventListener("click", async (e) => {
    const id = e.target.dataset.delete;
    if (!id) return;
    if (!confirm("Delete this budget?")) return;
    try {
      await Finura.del(`/budgets/${id}`);
      showToast("Budget deleted", "success");
      loadBudgets();
    } catch (err) {
      showToast(err.message, "error");
    }
  });
});
