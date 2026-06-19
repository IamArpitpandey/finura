

const FINURA_ICONS = {
  dashboard:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
  income:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 17l5-5 4 4 8-9" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 7h5v5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  expenses:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 7l5 5 4-4 8 9" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 17h5v-5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  budgets:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2.5" y="6" width="19" height="13" rx="2"/><path d="M2.5 10h19" /><circle cx="17" cy="14.5" r="1.4" fill="currentColor" stroke="none"/></svg>',
  goals:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="0.8" fill="currentColor" stroke="none"/></svg>',
  analytics:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 19V10" stroke-linecap="round"/><path d="M11 19V5" stroke-linecap="round"/><path d="M18 19v-7" stroke-linecap="round"/></svg>',
  reports:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 2.5h9l4 4V20a1.5 1.5 0 01-1.5 1.5h-11A1.5 1.5 0 016 20V2.5z"/><path d="M9 12.5h6M9 16h6" stroke-linecap="round"/></svg>',
  admin:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2.5l7.5 3.2v5.4c0 5-3.2 8-7.5 9.9-4.3-1.9-7.5-4.9-7.5-9.9V5.7L12 2.5z"/></svg>',
  menu:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18M3 12h18M3 18h18" stroke-linecap="round"/></svg>',
};

const FINURA_NAV = [
  { key: "dashboard", label: "Dashboard", href: "dashboard.html", icon: "dashboard" },
  { key: "income", label: "Income", href: "income.html", icon: "income" },
  { key: "expenses", label: "Expenses", href: "expenses.html", icon: "expenses" },
  { key: "budgets", label: "Budgets", href: "budgets.html", icon: "budgets" },
  { key: "goals", label: "Savings Goals", href: "goals.html", icon: "goals" },
  { key: "analytics", label: "Analytics", href: "analytics.html", icon: "analytics" },
  { key: "reports", label: "Reports", href: "reports.html", icon: "reports" },
];

function renderFinuraLayout() {
  Finura.guard();
  const user = Finura.getUser();
  const activeKey = window.FINURA_PAGE || "";
  const root = document.getElementById("layout-root");
  if (!root) return;

  const navItems = FINURA_NAV.map(
    (item) => `
      <a class="nav-item ${item.key === activeKey ? "active" : ""}" href="${item.href}">
        ${FINURA_ICONS[item.icon]}
        <span>${item.label}</span>
      </a>`
  ).join("");

  const adminItem =
    user && user.role === "admin"
      ? `<div class="nav-eyebrow">Admin</div>
         <a class="nav-item ${activeKey === "admin" ? "active" : ""}" href="admin.html">
           ${FINURA_ICONS.admin}
           <span>Platform</span>
         </a>`
      : "";

  root.innerHTML = `
    <button class="mobile-nav-toggle" id="mobileNavToggle" aria-label="Open menu">${FINURA_ICONS.menu}</button>
    <aside class="sidebar" id="finuraSidebar">
      <div class="sidebar-brand">
        <span class="mark">Fin<em>ura</em></span>
      </div>
      <nav class="sidebar-nav">
        <div class="nav-eyebrow">Workspace</div>
        ${navItems}
        ${adminItem}
      </nav>
      <div class="sidebar-footer">
        <div class="user-chip">
          <div class="avatar">${initialsOf(user?.fullName)}</div>
          <div class="who">
            <div class="name">${user?.fullName || "Account"}</div>
            <div class="role">${user?.role || "user"}</div>
          </div>
        </div>
        <button class="logout-btn" id="logoutBtn">Log out</button>
      </div>
    </aside>
  `;

  document.getElementById("logoutBtn").addEventListener("click", () => Finura.logout());

  const toggle = document.getElementById("mobileNavToggle");
  const sidebar = document.getElementById("finuraSidebar");
  if (toggle && sidebar) {
    toggle.addEventListener("click", () => sidebar.classList.toggle("open"));
    document.addEventListener("click", (e) => {
      if (!sidebar.contains(e.target) && !toggle.contains(e.target)) {
        sidebar.classList.remove("open");
      }
    });
  }
}

document.addEventListener("DOMContentLoaded", renderFinuraLayout);
