import { request } from "./client";

const path = (...parts) => parts.map(encodeURIComponent).join("/");
const withExchange = (exchange, params = {}) => ({ ...params, exchange });

export const api = {
  login: (username, password) => request("/api/auth/login", { method: "POST", body: { username, password } }),
  logout: () => request("/api/auth/logout", { method: "POST" }),
  me: () => request("/api/auth/me"),

  dashboard: (exchange) => request("/api/dashboard", { params: withExchange(exchange) }),
  penalty: (exchange) => request("/api/penalty", { params: withExchange(exchange) }),
  traderDetail: (exchange, tmId, userId) => request(`/api/traders/${path(exchange, tmId, userId)}`),

  alerts: (exchange, params) => request("/api/alerts", { params: withExchange(exchange, params) }),
  retryAlert: (id) => request(`/api/alerts/${path(id)}/retry`, { method: "POST" }),

  reports: (exchange) => request("/api/reports", { params: withExchange(exchange) }),
  latestReportUrl: (exchange) => `/api/reports/latest/download?exchange=${encodeURIComponent(exchange)}`,
  reportDownloadUrl: (id) => `/api/reports/${encodeURIComponent(id)}/download`,
  uploadReport: (file) => {
    const form = new FormData();
    form.append("file", file);
    return request("/api/reports/upload", { method: "POST", form });
  },

  contacts: (exchange) => request("/api/contacts", { params: withExchange(exchange) }),
  updateContact: (exchange, tmId, userId, body) =>
    request(`/api/contacts/${path(exchange, tmId, userId)}`, { method: "PUT", body }),
  deleteContact: (exchange, tmId, userId) => request(`/api/contacts/${path(exchange, tmId, userId)}`, { method: "DELETE" }),
  createLinkCode: (exchange, tmId, userId) =>
    request(`/api/contacts/${path(exchange, tmId, userId)}/telegram-code`, { method: "POST" }),
  unlinkTelegram: (exchange, tmId, userId) =>
    request(`/api/contacts/${path(exchange, tmId, userId)}/telegram`, { method: "DELETE" }),

  systemStatus: (exchange) => request("/api/system/status", { params: withExchange(exchange) }),
  pollNow: () => request("/api/system/poll-now", { method: "POST" }),
  testNotification: (channel) => request("/api/notifications/test", { method: "POST", body: { channel } }),
};
