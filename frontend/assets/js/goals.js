Finura.guard();

let goalsCache = [];

function daysLeftLabel(deadline) {
  if (!deadline) return "No deadline set";
  const diff = Math.ceil((new Date(deadline) - new Date()) / (1000 * 60 * 60 * 24));
  if (diff < 0) return "Past due";
  if (diff === 0) return "Due today";
  return `${diff} day${diff === 1 ? "" : "s"} left`;
}

function renderGoalCard(g) {
  const danger = g.deadline && new Date(g.deadline) < new Date() && g.progress < 100;
  const complete = g.progress >= 100;
  return `
    <div class="card stat-card">
      <div class="label">
        <span>${g.title}</span>
        <button class="icon-btn" data-delete="${g._id}" title="Delete goal" style="width:24px;height:24px;">🗑</button>
      </div>
      <div class="value ${complete ? "mint" : "gold"}">${g.progress}%</div>
      <div class="fill-rule ${danger ? "danger" : complete ? "safe" : ""}"><span style="width:${Math.min(100, g.progress)}%"></span></div>
      <div class="delta">${formatCurrency(g.savedAmount)} saved of ${formatCurrency(g.targetAmount)}</div>
      <div class="delta" style="margin-top:2px;">${g.deadline ? formatDate(g.deadline) + " · " + daysLeftLabel(g.deadline) : "No deadline set"}</div>
      ${complete
        ? `<div class="chip gold" style="margin-top:10px;">Goal reached 🎉</div>`
        : `<button class="btn btn-ghost btn-sm" data-contribute="${g._id}" style="margin-top:10px;width:100%;">+ Add to goal</button>`
      }
    </div>`;
}

async function loadGoals() {
  const grid = document.getElementById("goalsGrid");
  grid.innerHTML = `<div class="page-loader">Loading goals…</div>`;
  try {
    const { goals } = await Finura.get("/goals");
    goalsCache = goals;
    if (!goals.length) {
      grid.style.gridTemplateColumns = "1fr";
      grid.innerHTML = `<div class="card empty-state"><div class="glyph">+</div>No savings goals yet.<br><button class="btn btn-gold btn-sm" id="emptyAddGoal" style="margin-top:14px;">Create your first goal</button></div>`;
      document.getElementById("emptyAddGoal").addEventListener("click", () => openGoalModal());
      return;
    }
    grid.style.gridTemplateColumns = "repeat(3,1fr)";
    grid.innerHTML = goals.map(renderGoalCard).join("");
  } catch (err) {
    grid.innerHTML = `<div class="card empty-state">Could not load goals. ${err.message}</div>`;
  }
}

function openGoalModal() {
  document.getElementById("goalForm").reset();
  document.getElementById("goalSaved").value = 0;
  document.getElementById("goalModalOverlay").classList.add("open");
}

function closeGoalModal() {
  document.getElementById("goalModalOverlay").classList.remove("open");
}

async function handleGoalSubmit(e) {
  e.preventDefault();
  const payload = {
    title: document.getElementById("goalTitle").value.trim(),
    targetAmount: parseFloat(document.getElementById("goalTarget").value),
    savedAmount: parseFloat(document.getElementById("goalSaved").value) || 0,
    deadline: document.getElementById("goalDeadline").value || undefined,
  };
  const btn = document.getElementById("saveGoalBtn");
  btn.disabled = true;
  try {
    await Finura.post("/goals", payload);
    showToast("Savings goal created", "success");
    closeGoalModal();
    loadGoals();
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    btn.disabled = false;
  }
}

function openContributeModal(goalId) {
  document.getElementById("contributeForm").reset();
  document.getElementById("contributeGoalId").value = goalId;
  document.getElementById("contributeModalOverlay").classList.add("open");
}

function closeContributeModal() {
  document.getElementById("contributeModalOverlay").classList.remove("open");
}

async function handleContributeSubmit(e) {
  e.preventDefault();
  const id = document.getElementById("contributeGoalId").value;
  const amount = parseFloat(document.getElementById("contributeAmount").value);
  try {
    await Finura.post(`/goals/${id}/contribute`, { amount });
    showToast("Added to goal", "success");
    closeContributeModal();
    loadGoals();
  } catch (err) {
    showToast(err.message, "error");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  loadGoals();

  document.getElementById("openAddGoal").addEventListener("click", () => openGoalModal());
  document.getElementById("closeGoalModal").addEventListener("click", closeGoalModal);
  document.getElementById("cancelGoalModal").addEventListener("click", closeGoalModal);
  document.getElementById("goalForm").addEventListener("submit", handleGoalSubmit);
  document.getElementById("goalModalOverlay").addEventListener("click", (e) => {
    if (e.target.id === "goalModalOverlay") closeGoalModal();
  });

  document.getElementById("closeContributeModal").addEventListener("click", closeContributeModal);
  document.getElementById("cancelContribute").addEventListener("click", closeContributeModal);
  document.getElementById("contributeForm").addEventListener("submit", handleContributeSubmit);
  document.getElementById("contributeModalOverlay").addEventListener("click", (e) => {
    if (e.target.id === "contributeModalOverlay") closeContributeModal();
  });

  document.getElementById("goalsGrid").addEventListener("click", async (e) => {
    const delId = e.target.dataset.delete;
    const contribId = e.target.dataset.contribute;
    if (delId) {
      if (!confirm("Delete this savings goal?")) return;
      try {
        await Finura.del(`/goals/${delId}`);
        showToast("Goal deleted", "success");
        loadGoals();
      } catch (err) {
        showToast(err.message, "error");
      }
      return;
    }
    if (contribId) openContributeModal(contribId);
  });
});
