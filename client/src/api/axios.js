import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 30000, 
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isAuthCall = err.config?.url?.startsWith("/auth/");
    if (err.response?.status === 401 && !isAuthCall) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);


export function getErrorMessage(err, fallback = "Something went wrong") {
  // the server answered with its own message (validation, 404, 429...)
  if (err.response?.data?.message) return err.response.data.message;

  // the request took too long
  if (err.code === "ECONNABORTED" || err.code === "ETIMEDOUT") {
    return "The request timed out. Please try again.";
  }

  // no response at all: offline, server down, or blocked by CORS
  if (!err.response) {
    return navigator.onLine === false
      ? "You're offline. Check your internet connection and try again."
      : "Can't reach the server. Please try again in a moment.";
  }

  // the server answered with an error but no message
  if (err.response.status >= 500) {
    return "The server had a problem. Please try again shortly.";
  }

  return fallback;
}

export default api;