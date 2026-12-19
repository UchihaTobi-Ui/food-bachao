const API_BASE = "/api";

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    cache: "no-store",
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      msg = data.detail || data.error || msg;
    } catch {
      // ignore json parse errors
    }
    throw new Error(msg);
  }
  return res.json();
}

export const api = {
  getHealth: () => request("/health"),
  getSession: () => request("/session"),
  adminSetup: (body) => request("/auth/admin-setup", { method: "POST", body: JSON.stringify(body) }),
  adminLogin: (body) => request("/auth/admin-login", { method: "POST", body: JSON.stringify(body) }),
  userLogin: (body) => request("/auth/user-login", { method: "POST", body: JSON.stringify(body) }),
  googleLogin: (body) => request("/auth/google", { method: "POST", body: JSON.stringify(body) }),
  logout: () => request("/auth/logout", { method: "POST" }),
  getAdminConfig: () => request("/admin/config"),
  saveAdminConfig: (body) => request("/admin/config", { method: "POST", body: JSON.stringify(body) }),
  verifyAdminKey: (body) => request("/admin/verify-key", { method: "POST", body: JSON.stringify(body) }),
  getReports: () => request("/reports"),
  saveReport: (body) => request("/reports", { method: "POST", body: JSON.stringify(body) }),
  deleteReport: (id) => request(`/reports/${id}`, { method: "DELETE" }),
  askAdvisor: (question, provider = null, model = null) =>
    request("/advisor", {
      method: "POST",
      body: JSON.stringify({ question, provider, model }),
    }),

  getInstitutions: () => request("/institutions"),
  getNGOs: () => request("/ngos"),
  getDashboard: () => request("/dashboard"),
  getInventory: () => request("/inventory"),
  addInventory: (body) => request("/inventory", { method: "POST", body: JSON.stringify(body) }),
  updateInventory: (id, delta_kg) =>
    request(`/inventory/${id}`, { method: "PATCH", body: JSON.stringify({ delta_kg }) }),
  getProduction: () => request("/production"),
  createProduction: (body) =>
    request("/production", { method: "POST", body: JSON.stringify(body) }),
  predictDemand: (body) => request("/predict", { method: "POST", body: JSON.stringify(body) }),
  getPredictions: () => request("/predictions"),
  getSurplus: () => request("/surplus"),
  verifySurplus: (id, body) =>
    request(`/surplus/${id}/verify`, { method: "POST", body: JSON.stringify(body) }),
  getSurplusMatches: (id) => request(`/surplus/${id}/matches`),
  assignNGO: (id, ngo_id) =>
    request(`/surplus/${id}/assign`, { method: "POST", body: JSON.stringify({ ngo_id }) }),
  updateSurplusStatus: (id, status) =>
    request(`/surplus/${id}/status`, { method: "POST", body: JSON.stringify({ status }) }),
  getAnalytics: () => request("/analytics"),
  resetDemo: () => request("/reset-demo", { method: "POST" }),
  getDbStatus: () => request("/db/status"),
  createInstitution: (body) =>
    request("/admin/institutions", { method: "POST", body: JSON.stringify(body) }),
  deleteInstitution: (id) => request(`/admin/institutions/${id}`, { method: "DELETE" }),
  createNGO: (body) =>
    request("/admin/ngos", { method: "POST", body: JSON.stringify(body) }),
  deleteNGO: (id) => request(`/admin/ngos/${id}`, { method: "DELETE" }),
  deleteInventory: (id) => request(`/admin/inventory/${id}`, { method: "DELETE" }),
  deleteSurplus: (id) => request(`/admin/surplus/${id}`, { method: "DELETE" }),
  upsertTrend: (body) =>
    request("/admin/trends", { method: "POST", body: JSON.stringify(body) }),
};
