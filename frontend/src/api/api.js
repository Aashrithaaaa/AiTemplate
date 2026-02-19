// import axios from "axios";

// const api = axios.create({
//   baseURL: "http://127.0.0.1:8000",
// });

// api.interceptors.request.use((config) => {
//   const token = localStorage.getItem("token");
//   if (token) {
//     config.headers.Authorization = `Bearer ${token}`;
//   }
//   return config;
// });

// export default api;
import axios from "axios";

const api = axios.create({
  baseURL: "http://127.0.0.1:8000",
});

// Request interceptor - ADD TOKEN
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  console.log("🔑 API Request - Token exists:", !!token);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
    console.log("🔑 Adding token to request");
  } else {
    console.warn("⚠️ No token found for API request");
  }
  return config;
});

// Response interceptor - HANDLE 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.error("❌ 401 Unauthorized - Token invalid/expired");
      console.log("Clearing invalid token...");
      localStorage.removeItem("token");
      
      // Redirect to login if not already there
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;