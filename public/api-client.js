/**
 * Currenty API Client
 * Serves as the bridge between the frontend and the backend REST API.
 * Automatically reads the base URL from the current page origin.
 */
const API = (() => {
  const BASE = window.location.origin;
  const TOKEN_KEY = 'currenty_token';
  const USER_KEY  = 'currenty_user';

  // ── token helpers ─────────────────────────────────────────────
  function getToken()       { return localStorage.getItem(TOKEN_KEY); }
  function setToken(t)      { localStorage.setItem(TOKEN_KEY, t); }
  function getUser()        { try { return JSON.parse(localStorage.getItem(USER_KEY)); } catch { return null; } }
  function setUser(u)       { localStorage.setItem(USER_KEY, JSON.stringify(u)); }
  function clearSession()   { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); }
  function isLoggedIn()     { return !!getToken(); }

  function authHeaders() {
    const t = getToken();
    return t ? { 'Authorization': `Bearer ${t}`, 'Content-Type': 'application/json' }
             : { 'Content-Type': 'application/json' };
  }

  // ── low-level fetch ───────────────────────────────────────────
  async function req(method, path, body) {
    try {
      const opts = { method, headers: authHeaders() };
      if (body) opts.body = JSON.stringify(body);
      const res = await fetch(BASE + path, opts);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: json.error || json.message || `HTTP ${res.status}` };
      }
      return json.success !== undefined ? json : { success: true, data: json };
    } catch (err) {
      return { success: false, error: 'Brak połączenia z serwerem.' };
    }
  }

  // ── auth ──────────────────────────────────────────────────────
  async function register(payload) {
    return req('POST', '/api/auth/register', payload);
  }

  async function login(payload) {
    const res = await req('POST', '/api/auth/login', payload);
    if (res.success && res.data?.token) {
      setToken(res.data.token);
      setUser(res.data.user);
    }
    return res;
  }

  function logout() {
    clearSession();
  }

  async function forgotPassword(payload) {
    return req('POST', '/api/auth/forgot-password', payload);
  }

  async function resetPassword(payload) {
    return req('POST', '/api/auth/reset-password', payload);
  }

  // ── rates ─────────────────────────────────────────────────────
  async function getRate(currency, date) {
    const qs = date ? `?date=${date}` : '';
    return req('GET', `/api/rates/${currency}${qs}`);
  }

  async function getRateHistory(currency, { startDate, endDate, days = 30 } = {}) {
    const params = new URLSearchParams();
    if (startDate) params.set('startDate', startDate);
    if (endDate)   params.set('endDate', endDate);
    if (!startDate && !endDate) params.set('days', days);
    return req('GET', `/api/rates/${currency}/history?${params}`);
  }

  // ── profile & history ─────────────────────────────────────────
  async function getProfile() {
    return req('GET', '/api/profile');
  }

  async function getSearchHistory() {
    return req('GET', '/api/profile/history');
  }

  // ── currencies ────────────────────────────────────────────────
  async function getCurrencies() {
    return req('GET', '/api/currencies');
  }

  // ── admin ─────────────────────────────────────────────────────
  async function adminGetStats()                     { return req('GET',    '/api/admin/stats'); }
  async function adminListUsers(params = {})         { return req('GET',    `/api/admin/users?${new URLSearchParams(params)}`); }
  async function adminGetUser(id)                    { return req('GET',    `/api/admin/users/${id}`); }
  async function adminUpdateRole(id, role)           { return req('PATCH',  `/api/admin/users/${id}/role`, { role }); }
  async function adminResetPassword(id, password)   { return req('PATCH',  `/api/admin/users/${id}/password`, { password }); }
  async function adminDeleteUser(id)                 { return req('DELETE', `/api/admin/users/${id}`); }
  async function adminClearHistory(id)               { return req('DELETE', `/api/admin/users/${id}/history`); }

  // ── manager ───────────────────────────────────────────────────
  async function managerListUsers(params = {})       { return req('GET',    `/api/manager/users?${new URLSearchParams(params)}`); }
  async function managerGetUser(id)                  { return req('GET',    `/api/manager/users/${id}`); }
  async function managerUpdateEmail(id, email)       { return req('PATCH',  `/api/manager/users/${id}/email`, { email }); }
  async function managerResetPassword(id, password) { return req('PATCH',  `/api/manager/users/${id}/password`, { password }); }
  async function managerClearHistory(id)             { return req('DELETE', `/api/manager/users/${id}/history`); }

  return {
    // session
    getToken, getUser, isLoggedIn, logout,
    // auth
    register, login, forgotPassword, resetPassword,
    // rates
    getRate, getRateHistory,
    // profile
    getProfile, getSearchHistory,
    // currencies
    getCurrencies,
    // admin
    adminGetStats, adminListUsers, adminGetUser, adminUpdateRole,
    adminResetPassword, adminDeleteUser, adminClearHistory,
    // manager
    managerListUsers, managerGetUser, managerUpdateEmail,
    managerResetPassword, managerClearHistory,
  };
})();
