export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const TOKEN_KEY = "shopsense_token";
export const tokenStore = {
  get: () => (typeof window === "undefined" ? null : window.localStorage.getItem(TOKEN_KEY)),
  set: (t) => window.localStorage.setItem(TOKEN_KEY, t),
  clear: () => window.localStorage.removeItem(TOKEN_KEY),
};
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}
/** Turn FastAPI error bodies into one readable sentence. */
function errorMessage(body, fallback) {
  const detail = body?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail.map((d) => `${(d.loc ?? []).slice(1).join(".")}: ${d.msg ?? "invalid"}`).join("; ");
  }
  return fallback;
}
async function request(path, init = {}, auth = true) {
  const headers = new Headers(init.headers);
  if (auth) {
    const token = tokenStore.get();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, { ...init, headers });
  } catch {
    throw new ApiError("Cannot reach the server. Is the backend running on " + API_URL + "?", 0);
  }
  if (res.status === 204) return undefined;
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(errorMessage(body, `Request failed (${res.status})`), res.status);
  return body;
}
const json = (method, data) => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(data),
});
export const api = {
  register: (name, email, password) =>
    request("/auth/register", json("POST", { name, email, password }), false),
  login: async (email, password) => {
    // OAuth2 password flow expects form data with "username" and "password"
    const body = new URLSearchParams({ username: email, password });
    return request(
      "/auth/login",
      { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body },
      false,
    );
  },
  me: () => request("/auth/me"),
  predict: (session) => request("/predict", json("POST", session)),
  history: (params) => {
    const qs = new URLSearchParams({
      q: params.q,
      outcome: params.outcome,
      page: String(params.page),
      page_size: String(params.pageSize),
    });
    return request(`/history?${qs}`);
  },
  historySummary: () => request("/history/summary"),
  updateNote: (id, note) => request(`/history/${id}`, json("PUT", { note })),
  deletePrediction: (id) => request(`/history/${id}`, { method: "DELETE" }),
  metrics: () => request("/metrics"),
  adminStats: () => request("/admin/stats"),
  adminUsers: () => request("/admin/users"),
  adminPredictions: (page) => request(`/admin/predictions?page=${page}`),
  adminSetRole: (id, role) => request(`/admin/users/${id}/role`, json("PUT", { role })),
  adminDeleteUser: (id) => request(`/admin/users/${id}`, { method: "DELETE" }),
  adminReload: () => request("/admin/reload-model", { method: "POST" }),
  adminRetrain: () => request("/admin/retrain", { method: "POST" }),
};
