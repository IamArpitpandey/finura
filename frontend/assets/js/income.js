Finura.guard();

let incomeCache = [];

function openIncomeModal(entry = null) {
  const overlay = document.getElementById("incomeModalOverlay");
  const title = document.getElementById("incomeModalTitle");
  const form = document.getElementById("incomeForm");
  form.reset();

  if (entry) {
    title.textContent = "Edit income";
    document.getElementById("incomeId").value = entry._id;
    document.getElementById("incAmount").value = entry.amount;
    document.getElementById("incSource").value = entry.source;
    document.getElementById("incCategory").value = entry.category;
    document.getElementById("incDate").value = entry.date.slice(0, 10);
    document.getElementById("incNotes").value = entry.notes || "";
  } else {
    title.textContent = "Add income";
    document.getElementById("incomeId").value = "";
    document.getElementById("incDate").value = todayISO();
  }
  overlay.classList.add("open");
}

function closeIncomeModal() {
  document.getElementById("incomeModalOverlay").classList.remove("open");
}

async function loadIncome() {
  const tbody = document.getElementById("incomeBody");
  try {
    const { entries } = await Finura.get("/income");
    incomeCache = entries;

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
      tbody.innerHTML = `<tr><td colspan="5" class="empty-state"><div class="glyph">+</div>No income logged yet. Add your first entry.</td></tr>`;
      return;
    }

    tbody.innerHTML = entries
      .map(
        (e) => `
        <tr>
          <td>${formatDate(e.date)}</td>
          <td>${e.source}</td>
          <td><span class="chip gold">${e.category}</span></td>
          <td class="amt in" style="text-align:right">+ ${formatCurrency(e.amount)}</td>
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
    tbody.innerHTML = `<tr><td colspan="5" class="empty-state">Could not load income. ${err.message}</td></tr>`;
  }
}

async function handleIncomeSubmit(e) {
  e.preventDefault();
  const id = document.getElementById("incomeId").value;
  const payload = {
    amount: parseFloat(document.getElementById("incAmount").value),
    source: document.getElementById("incSource").value.trim(),
    category: document.getElementById("incCategory").value,
    date: document.getElementById("incDate").value,
    notes: document.getElementById("incNotes").value.trim(),
  };

  const btn = document.getElementById("saveIncomeBtn");
  btn.disabled = true;
  try {
    if (id) {
      await Finura.put(`/income/${id}`, payload);
      showToast("Income entry updated", "success");
    } else {
      await Finura.post("/income", payload);
      showToast("Income added", "success");
    }
    closeIncomeModal();
    loadIncome();
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    btn.disabled = false;
  }
}

function wireIncomeTableActions() {
  document.getElementById("incomeBody").addEventListener("click", async (e) => {
    const editId = e.target.dataset.edit;
    const deleteId = e.target.dataset.delete;

    if (editId) {
      const entry = incomeCache.find((x) => x._id === editId);
      if (entry) openIncomeModal(entry);
    }

    if (deleteId) {
      if (!confirm("Delete this income entry? This cannot be undone.")) return;
      try {
        await Finura.del(`/income/${deleteId}`);
        showToast("Income entry deleted", "success");
        loadIncome();
      } catch (err) {
        showToast(err.message, "error");
      }
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  loadIncome();
  wireIncomeTableActions();
  document.getElementById("openAddIncome").addEventListener("click", () => openIncomeModal());
  document.getElementById("closeIncomeModal").addEventListener("click", closeIncomeModal);
  document.getElementById("cancelIncomeModal").addEventListener("click", closeIncomeModal);
  document.getElementById("incomeForm").addEventListener("submit", handleIncomeSubmit);
  document.getElementById("incomeModalOverlay").addEventListener("click", (e) => {
    if (e.target.id === "incomeModalOverlay") closeIncomeModal();
  });
});
