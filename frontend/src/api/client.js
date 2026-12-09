export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

function errorMessage(data, status) {
  if (typeof data?.detail === "string") return data.detail;
  if (Array.isArray(data?.detail)) return data.detail.map((item) => item.msg).join("; ");
  if (data === null && status >= 500) return "Cannot reach the API server. Is the backend running on port 8185?";
  return `Request failed (${status})`;
}

export async function request(path, { method = "GET", body, form, params, signal } = {}) {
  const query = params
    ? "?" + new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")).toString()
    : "";
  const options = { method, credentials: "same-origin", headers: { Accept: "application/json" }, signal };
  if (form) {
    options.body = form;
  } else if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(path + (query === "?" ? "" : query), options);
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError(0, "Cannot reach the API server. Is the backend running on port 8185?");
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && !path.startsWith("/api/auth/") && unauthorizedHandler) unauthorizedHandler();
    throw new ApiError(response.status, errorMessage(data, response.status));
  }
  return data;
}
