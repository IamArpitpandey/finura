
const Finura = {
  TOKEN_KEY: "finura_token",
  USER_KEY: "finura_user",

  getToken() {
    return localStorage.getItem(this.TOKEN_KEY);
  },

  getUser() {
    const raw = localStorage.getItem(this.USER_KEY);
    return raw ? JSON.parse(raw) : null;
  },

  setSession(token, user) {
    localStorage.setItem(this.TOKEN_KEY, token);
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
  },

  clearSession() {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
  },

 
  guard() {
    if (!this.getToken()) {
      window.location.href = "index.html";
    }
  },

  
  redirectIfLoggedIn() {
    if (this.getToken()) {
      window.location.href = "dashboard.html";
    }
  },

  logout() {
    this.clearSession();
    window.location.href = "index.html";
  },

  async request(path, options = {}) {
    const token = this.getToken();
    const headers = {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    };
    if (token) headers.Authorization = `Bearer ${token}`;

    let response;
    try {
      response = await fetch(`${FINURA_API_BASE}${path}`, { ...options, headers });
    } catch (networkErr) {
      throw new Error(
        "Could not reach the Finura server. Is the backend running on localhost:5000?"
      );
    }

    if (response.status === 401) {
      this.clearSession();
      if (!window.location.pathname.endsWith("index.html") && window.location.pathname !== "/") {
        window.location.href = "index.html";
      }
    }

    const isJson = response.headers.get("content-type")?.includes("application/json");
    const body = isJson ? await response.json() : null;

    if (!response.ok) {
      throw new Error(body?.message || `Request failed (${response.status})`);
    }

    return body;
  },

  get(path) {
    return this.request(path, { method: "GET" });
  },
  post(path, data) {
    return this.request(path, { method: "POST", body: JSON.stringify(data) });
  },
  put(path, data) {
    return this.request(path, { method: "PUT", body: JSON.stringify(data) });
  },
  del(path) {
    return this.request(path, { method: "DELETE" });
  },
};



function formatCurrency(amount) {
  const value = Number(amount) || 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function currentMonthStr() {
  return new Date().toISOString().slice(0, 7);
}

function initialsOf(name) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return parts.length > 1
    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    : parts[0].slice(0, 2).toUpperCase();
}
