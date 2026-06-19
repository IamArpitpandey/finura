Finura.guard();

let expenseCache = [];

function openExpenseModal(entry = null) {
  const overlay = document.getElementById("expenseModalOverlay");
  const title = document.getElementById("expenseModalTitle");
  const form = document.getElementById("expenseForm");
  form.reset();

  if (entry) {
    title.textContent = "Edit expense";
    document.getElementById("expenseId").value = entry._id;
    document.getElementById("expAmount").value = entry.amount;
    document.getElementById("expDescription").value = entry.description || "";
    document.getElementById("expCategory").value = entry.category;
    document.getElementById("expDate").value = entry.date.slice(0, 10);
  } else {
    title.textContent = "Add expense";
    document.getElementById("expenseId").value = "";
    document.getElementById("expDate").value = todayISO();
  }
  overlay.classList.add("open");
}

function closeExpenseModal() {
  document.getElementById("expenseModalOverlay").classList.remove("open");
}

async function loadExpenses() {
  const tbody = document.getElementById("expenseBody");
  try {
    const { entries } = await Finura.get("/expenses");
    expenseCache = entries;

    const total = entries.reduce((s, e) => s + e.amount, 0);
    const monthKey = currentMonthStr();
    const monthTotal = entries
      .filter((e) => e.date.slice(0, 7) === monthKey)
      .reduce((s, e) => s + e.amount, 0);

    document.getElementById("sumTotal").textContent = formatCurrency(total);
    document.getElementById("sumMonth").textContent = formatCurrency(monthTotal);
    document.getElementById("sumCount").textContent = entries.length;
    document.getElementById("listMeta").textContent = `${entries.length} entries`;

    if (!entries.length) {
      tbody.innerHTML = `<tr><td colspan="5" class="empty-state"><div class="glyph">+</div>No expenses logged yet. Add your first entry.</td></tr>`;
      return;
    }

    tbody.innerHTML = entries
      .map(
        (e) => `
        <tr>
          <td>${formatDate(e.date)}</td>
          <td>${e.description || "—"}</td>
          <td><span class="chip">${e.category}</span></td>
          <td class="amt out" style="text-align:right">− ${formatCurrency(e.amount)}</td>
          <td>
            <div class="row-actions">
              <button class="icon-btn" data-edit="${e._id}" title="Edit">✎</button>
              <button class="icon-btn" data-delete="${e._id}" title="Delete">🗑</button>
            </div>
          </td>
        </tr>`
      )
      .join("");
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="5" class="empty-state">Could not load expenses. ${err.message}</td></tr>`;
  }
}

async function handleExpenseSubmit(e) {
  e.preventDefault();
  const id = document.getElementById("expenseId").value;
  const payload = {
    amount: parseFloat(document.getElementById("expAmount").value),
    description: document.getElementById("expDescription").value.trim(),
    category: document.getElementById("expCategory").value,
    date: document.getElementById("expDate").value,
  };

  const btn = document.getElementById("saveExpenseBtn");
  btn.disabled = true;
  try {
    if (id) {
      await Finura.put(`/expenses/${id}`, payload);
      showToast("Expense updated", "success");
    } else {
      await Finura.post("/expenses", payload);
      showToast("Expense added", "success");
    }
    closeExpenseModal();
    loadExpenses();
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    btn.disabled = false;
  }
}

function wireExpenseTableActions() {
  document.getElementById("expenseBody").addEventListener("click", async (e) => {
    const editId = e.target.dataset.edit;
    const deleteId = e.target.dataset.delete;

    if (editId) {
      const entry = expenseCache.find((x) => x._id === editId);
      if (entry) openExpenseModal(entry);
    }

    if (deleteId) {
      if (!confirm("Delete this expense? This cannot be undone.")) return;
      try {
        await Finura.del(`/expenses/${deleteId}`);
        showToast("Expense deleted", "success");
        loadExpenses();
      } catch (err) {
        showToast(err.message, "error");
      }
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  loadExpenses();
  wireExpenseTableActions();
  document.getElementById("openAddExpense").addEventListener("click", () => openExpenseModal());
  document.getElementById("closeExpenseModal").addEventListener("click", closeExpenseModal);
  document.getElementById("cancelExpenseModal").addEventListener("click", closeExpenseModal);
  document.getElementById("expenseForm").addEventListener("submit", handleExpenseSubmit);
  document.getElementById("expenseModalOverlay").addEventListener("click", (e) => {
    if (e.target.id === "expenseModalOverlay") closeExpenseModal();
  });
});
