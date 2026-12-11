import axios from "axios";

const api = axios.create({ baseURL: "/api" });

// Before every request: attach the token if the user is logged in
api.interceptors.request.use((config) => {
  try {
    const saved = JSON.parse(localStorage.getItem("user"));
    if (saved?.token) {
      config.headers.Authorization = `Bearer ${saved.token}`;
    }
  } catch {
    // ignore broken saved data
  }
  return config;
});

// Turn any error into a simple readable message
export const getErrorMessage = (error) =>
  error.response?.data?.message || error.message || "Something went wrong";

export default api;