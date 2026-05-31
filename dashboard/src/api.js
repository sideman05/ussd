import axios from "axios";
import { clearAuthSession, getAuthToken } from "./auth.js";

export const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && window.location.pathname !== "/login") {
      clearAuthSession();
      window.location.assign("/login");
    }
    return Promise.reject(error);
  }
);

export function unwrapResponse(response) {
  return response?.data?.data ?? response?.data ?? null;
}

export function getErrorMessage(error) {
  if (!error?.response) {
    return "Backend is not reachable. Make sure the backend is running on port 5000.";
  }

  return (
    error.response.data?.error ||
    error.response.data?.message ||
    "Unable to load ShehenaNet data right now."
  );
}

export default api;
