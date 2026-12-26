import axios from "axios";

const API = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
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

export const registerUser = (data: {
  fullName: string;
  email: string;
  password: string;
}) => API.post("/auth/register", data);

export const loginUser = (data: { email: string; password: string }) =>
  API.post("/auth/login", data);

export const getCurrentUser = () => API.get("/auth/me");

// ───────── ASSET APIs ─────────

export const getAssets = () => API.get("/assets");

export const getAssetById = (id: number | string) => API.get(`/assets/${id}`);

export const getAssetsByCategory = (category: string) =>
  API.get(`/assets/category/${category}`);

// ───────── PORTFOLIO APIs ─────────

export const getPortfolioHoldings = () => API.get("/portfolio");
export const getPortfolio = getPortfolioHoldings;

// ───────── TRADE APIs ─────────

export const buyAsset = (assetId: number | string, quantity: number) =>
  API.post(`/trade/buy?assetId=${assetId}&quantity=${quantity}`);

export const sellAsset = (assetId: number | string, quantity: number) =>
  API.post(`/trade/sell?assetId=${assetId}&quantity=${quantity}`);

// ───────── PROPERTY LISTING APIs (Phase 2) ─────────

// Do NOT set Content-Type manually — browser adds the multipart boundary automatically
export const submitProperty = (formData: FormData) =>
  API.post("/properties", formData);

export const getMySubmissions = () => API.get("/properties/my-submissions");

// ───────── ADMIN PROPERTY REVIEW APIs (Phase 2) ─────────

export const getAdminPendingProperties = () =>
  API.get("/admin/properties/pending");

export const getAdminAllProperties = () => API.get("/admin/properties");

export const approveProperty = (id: number) =>
  API.post(`/admin/properties/${id}/approve`);

export const rejectProperty = (id: number, reason: string) =>
  API.post(`/admin/properties/${id}/reject`, { reason });

export const updatePropertyListingStatus = (id: number, status: string) =>
  API.patch(`/admin/properties/${id}/listing-status?status=${status}`);