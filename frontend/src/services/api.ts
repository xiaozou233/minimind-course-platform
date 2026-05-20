const configuredApiBase = import.meta.env.VITE_API_BASE_URL?.trim();
export const API_BASE = (configuredApiBase || "/api").replace(/\/+$/, "") || "/api";

export function buildApiUrl(path: string) {
  if (/^https?:\/\//i.test(path)) return path;
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE}${suffix}`;
}

function normalizeWsBase(value: string) {
  const trimmed = value.trim().replace(/\/+$/, "");
  if (trimmed.startsWith("https://")) return `wss://${trimmed.slice("https://".length)}`;
  if (trimmed.startsWith("http://")) return `ws://${trimmed.slice("http://".length)}`;
  return trimmed;
}

export function buildWsUrl(path: string) {
  const configuredWsBase = import.meta.env.VITE_WS_BASE_URL?.trim();
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  const base = configuredWsBase ? normalizeWsBase(configuredWsBase) : `${protocol}//${window.location.host}`;
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `${base}${suffix}`;
}

function getToken() {
  return localStorage.getItem("token") || "";
}

async function fetchJSON(path: string, options: RequestInit = {}) {
  const url = buildApiUrl(path);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((options.headers as Record<string, string>) || {}),
  };
  const token = getToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}

export const authAPI = {
  register: (body: { phone: string; name: string; id_card: string; password: string }) =>
    fetchJSON("/auth/register", { method: "POST", body: JSON.stringify(body) }),

  login: (body: { phone: string; password: string }) =>
    fetchJSON("/auth/login", { method: "POST", body: JSON.stringify(body) }),

  me: () => fetchJSON("/auth/me"),
};

export const sshAPI = {
  getConfig: () => fetchJSON("/ssh/config"),
  saveConfig: (body: { host: string; port: number; username: string; password?: string }) =>
    fetchJSON("/ssh/config", { method: "POST", body: JSON.stringify(body) }),
  deleteConfig: () => fetchJSON("/ssh/config", { method: "DELETE" }),
};

export const adminAPI = {
  getUsers: () => fetchJSON("/admin/users"),
  updateStatus: (id: number, status: string) =>
    fetchJSON(`/admin/users/${id}/status`, { method: "PUT", body: JSON.stringify({ status }) }),
  getStats: () => fetchJSON("/admin/stats"),
};

export type AssistantProvider = "deepseek" | "kimi" | "auto";

export type AssistantMessage = {
  role: "user" | "assistant";
  content: string;
};

export const assistantAPI = {
  chat: (body: {
    provider?: AssistantProvider;
    stage: string;
    message: string;
    history?: AssistantMessage[];
  }) => fetchJSON("/assistant/chat", { method: "POST", body: JSON.stringify(body) }),
};
