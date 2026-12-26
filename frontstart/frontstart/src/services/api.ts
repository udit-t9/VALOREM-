import axios from "axios";

const API = axios.create({
baseURL:
  import.meta.env.VITe ||
  (import.meta.env.DEV
    ? "http://localhost:8081/api"
    : "https://valorem-backend.onrender.com/api"),
});

// Automatically attach JWT token to every request when logged in
API.interceptors.request.use((config) => {
  const token = localStorage.getItem("valorem_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ───────── AUTH APIs ─────────

export const registerUser = (data) => API.post("/auth/register", data);

export const loginUser = (data) => API.post("/auth/login", data);

export const getCurrentUser = () => API.get("/auth/me");

// ───────── ASSET APIs ─────────

export const getAssets = () => API.get("/assets");

export const getAssetById = (id) => API.get(`/assets/${id}`);

export const getAssetsByCategory = (category) =>
  API.get(`/assets/category/${category}`);

// ───────── PORTFOLIO APIs ─────────

export const getPortfolioHoldings = () => API.get("/portfolio");
export const getPortfolio = getPortfolioHoldings;

// ───────── TRADE APIs ─────────

export const buyAsset = (assetId, quantity) =>
  API.post(`/trade/buy?assetId=${assetId}&quantity=${quantity}`);

export const sellAsset = (assetId, quantity) =>
  API.post(`/trade/sell?assetId=${assetId}&quantity=${quantity}`);

// ───────── PROPERTY LISTING APIs (Phase 2) ─────────

// Do NOT set Content-Type manually — browser adds the multipart boundary automatically
export const submitProperty = (formData) => API.post("/properties", formData);

export const getMySubmissions = () => API.get("/properties/my-submissions");

// ───────── ADMIN PROPERTY REVIEW APIs (Phase 2) ─────────

export const getAdminPendingProperties = () =>
  API.get("/admin/properties/pending");

export const getAdminAllProperties = () => API.get("/admin/properties");

export const approveProperty = (id) =>
  API.post(`/admin/properties/${id}/approve`);

export const rejectProperty = (id, reason) =>
  API.post(`/admin/properties/${id}/reject`, { reason });

export const updatePropertyListingStatus = (id, status) =>
  API.patch(`/admin/properties/${id}/listing-status?status=${status}`);