import { request } from "./client";

/** The console monitors MCX only; the API still takes the exchange so other exchanges can come back later. */
export const EXCHANGE = "MCX";

const path = (...parts) => parts.map(encodeURIComponent).join("/");
const mcx = (params = {}) => ({ ...params, exchange: EXCHANGE });

export const api = {
  login: (username, password) => request("/api/auth/login", { method: "POST", body: { username, password } }),
  logout: () => request("/api/auth/logout", { method: "POST" }),
  me: () => request("/api/auth/me"),

  dashboard: () => request("/api/dashboard", { params: mcx() }),
  penalty: () => request("/api/penalty", { params: mcx() }),
  traderDetail: (tmId, userId) => request(`/api/traders/${path(EXCHANGE, tmId, userId)}`),

  alerts: (params) => request("/api/alerts", { params: mcx(params) }),
  retryAlert: (id) => request(`/api/alerts/${path(id)}/retry`, { method: "POST" }),

  reports: () => request("/api/reports", { params: mcx() }),
  latestReportUrl: () => `/api/reports/latest/download?exchange=${EXCHANGE}`,
  reportDownloadUrl: (id) => `/api/reports/${encodeURIComponent(id)}/download`,
  uploadReport: (file) => {
    const form = new FormData();
    form.append("file", file);
    return request("/api/reports/upload", { method: "POST", form });
  },

  contacts: () => request("/api/contacts", { params: mcx() }),
  updateContact: (tmId, userId, body) => request(`/api/contacts/${path(EXCHANGE, tmId, userId)}`, { method: "PUT", body }),
  createLinkCode: (tmId, userId) => request(`/api/contacts/${path(EXCHANGE, tmId, userId)}/telegram-code`, { method: "POST" }),
  unlinkTelegram: (tmId, userId) => request(`/api/contacts/${path(EXCHANGE, tmId, userId)}/telegram`, { method: "DELETE" }),

  systemStatus: () => request("/api/system/status", { params: mcx() }),
  pollNow: () => request("/api/system/poll-now", { method: "POST" }),
  testNotification: (channel) => request("/api/notifications/test", { method: "POST", body: { channel } }),
};
