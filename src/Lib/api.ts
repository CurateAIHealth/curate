
import axios from "axios";
import { randomBytes } from "crypto";
const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Centralised response handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Session is missing, expired, or invalid.
      // Do not redirect automatically here until
      // public routes and login flow are accounted for.
    }

    return Promise.reject(error);
  }
);

export default api;
