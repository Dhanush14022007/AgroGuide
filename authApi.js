/**
 * AgroGuide Authentication API Client.
 */

const TOKEN_KEY = "agroguide_auth_token";

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY) || "";
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function authFetch(url, options = {}) {
  const token = getAuthToken();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(url, {
    credentials: "same-origin",
    ...options,
    headers,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export function fetchAuthConfig() {
  return authFetch("/api/auth/config", { method: "GET" });
}

export function fetchCurrentUser() {
  return authFetch("/api/auth/me", { method: "GET" });
}

export function fetchDashboard() {
  return authFetch("/api/auth/dashboard", { method: "GET" });
}

export async function registerAccount(payload) {
  const data = await authFetch("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (data.token) setAuthToken(data.token);
  return data;
}

export async function loginPassword(payload) {
  const data = await authFetch("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (data.token) setAuthToken(data.token);
  return data;
}

export function sendOtp(payload) {
  return authFetch("/api/auth/send-otp", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function verifyOtp(payload) {
  const data = await authFetch("/api/auth/verify-otp", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (data.token) setAuthToken(data.token);
  return data;
}

export async function googleSignIn(payload) {
  const data = await authFetch("/api/auth/google", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (data.token) setAuthToken(data.token);
  return data;
}

export function forgotPassword(payload) {
  return authFetch("/api/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function resetPassword(payload) {
  return authFetch("/api/auth/reset-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateAccountProfile(payload) {
  return authFetch("/api/auth/profile", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function logoutAccount() {
  try {
    await authFetch("/api/auth/logout", { method: "POST", body: "{}" });
  } finally {
    setAuthToken("");
  }
}
