Finura.guard();

document.addEventListener("DOMContentLoaded", () => {
  const user = Finura.getUser();
  if (!user || user.role !== "admin") {
    showToast("Admin access only", "error");
    window.location.href = "dashboard.html";
    return;
  }
  loadAdmin();

  document.getElementById("usersBody").addEventListener("click", handleUsersTableClick);
  document.getElementById("usersBody").addEventListener("change", handleRoleChange);
});

async function loadAdmin() {
  await Promise.all([loadStats(), loadUsers()]);
}

async function loadStats() {
  try {
    const stats = await Finura.get("/admin/stats");
    document.getElementById("admTotalUsers").textContent = stats.totalUsers;
    document.getElementById("admTotalIncome").textContent = formatCurrency(stats.totalIncomeRecorded);
    document.getElementById("admIncomeEntries").textContent = `${stats.totalIncomeEntries} entries`;
    document.getElementById("admTotalExpense").textContent = formatCurrency(stats.totalExpenseRecorded);
    document.getElementById("admExpenseEntries").textContent = `${stats.totalExpenseEntries} entries`;
    const net = stats.totalIncomeRecorded - stats.totalExpenseRecorded;
    const netEl = document.getElementById("admNet");
    netEl.textContent = formatCurrency(net);
    netEl.className = "value " + (net >= 0 ? "mint" : "coral");

    const tbody = document.getElementById("recentUsersBody");
    if (!stats.recentUsers.length) {
      tbody.innerHTML = `<tr><td colspan="4" class="empty-state">No users yet.</td></tr>`;
      return;
    }
    tbody.innerHTML = stats.recentUsers
      .map(
        (u) => `
        <tr>
          <td>${u.fullName}</td>
          <td>${u.email}</td>
          <td><span class="chip ${u.role === "admin" ? "gold" : ""}">${u.role}</span></td>
          <td>${formatDate(u.createdAt)}</td>
        </tr>`
      )
      .join("");
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function loadUsers() {
  const tbody = document.getElementById("usersBody");
  try {
    const { users } = await Finura.get("/admin/users");
    const me = Finura.getUser();
    document.getElementById("userCountMeta").textContent = `${users.length} total`;

    if (!users.length) {
      tbody.innerHTML = `<tr><td colspan="5" class="empty-state">No users yet.</td></tr>`;
      return;
    }

    tbody.innerHTML = users
      .map((u) => {
        const isSelf = u.id === me.id;
        return `
        <tr>
          <td>${u.fullName}</td>
          <td>${u.email}</td>
          <td>
            <select class="role-select" data-userid="${u.id}" ${isSelf ? "disabled" : ""} style="background:var(--surface-soft);color:var(--text-hi);border:1px solid var(--hairline);border-radius:8px;padding:5px 8px;font-size:12.5px;">
              <option value="user" ${u.role === "user" ? "selected" : ""}>user</option>
              <option value="admin" ${u.role === "admin" ? "selected" : ""}>admin</option>
            </select>
          </td>
          <td>${formatDate(u.createdAt)}</td>
          <td style="text-align:right">
            <button class="icon-btn" data-delete="${u.id}" title="${isSelf ? "You can't delete your own account here" : "Delete user"}" ${isSelf ? "disabled" : ""}>🗑</button>
          </td>
        </tr>`;
      })
      .join("");
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="5" class="empty-state">Could not load users. ${err.message}</td></tr>`;
  }
}

async function handleRoleChange(e) {
  const select = e.target.closest(".role-select");
  if (!select) return;
  const id = select.dataset.userid;
  const role = select.value;
  try {
    await Finura.put(`/admin/users/${id}/role`, { role });
    showToast("Role updated", "success");
    loadStats();
  } catch (err) {
    showToast(err.message, "error");
    loadUsers();
  }
}

async function handleUsersTableClick(e) {
  const id = e.target.dataset.delete;
  if (!id) return;
  if (!confirm("Remove this user and all their data? This cannot be undone.")) return;
  try {
    await Finura.del(`/admin/users/${id}`);
    showToast("User removed", "success");
    loadAdmin();
  } catch (err) {
    showToast(err.message, "error");
  }
}
