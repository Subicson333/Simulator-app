import axios from "axios";

// Dynamically determine API URL based on hostname
const getApiBaseUrl = () => {
  // Priority 1: Explicit environment variable
  if (process.env.REACT_APP_API_URL) {
    return process.env.REACT_APP_API_URL;
  }

  const hostname = window.location.hostname;
  
  // Priority 2: Match frontend port to backend port
  // If frontend is on localhost:3000, backend is on localhost:5000
  // If frontend is on 192.168.1.7:3000, backend is on 192.168.1.7:5000
  
  // For localhost and 127.0.0.1, always use the same hostname
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return `http://${hostname}:5000`;
  }
  
  // For IP addresses (e.g., 192.168.1.7), use the same IP
  // This allows devices on the same network to access the app
  if (hostname.match(/^\d+\.\d+\.\d+\.\d+$/)) {
    return `http://${hostname}:5000`;
  }
  
  // Fallback: use current hostname
  return `http://${hostname}:5000`;
};

const API_BASE_URL = getApiBaseUrl();

// Log the API URL in development for debugging
if (process.env.NODE_ENV === 'development') {
  console.log('🔌 API Base URL:', API_BASE_URL);
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add token to requests if available
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  login: (username: string, password: string) =>
    apiClient.post("/api/auth/login", { username, password }),
};

export const candidatesAPI = {
  getAll: () => apiClient.get("/api/candidates"),
  getById: (id: string) => apiClient.get(`/api/candidates/${id}`),
  create: (data: any) => apiClient.post("/api/candidates", data),
  update: (id: string, data: any) => apiClient.put(`/api/candidates/${id}`, data),
  markAsHired: (id: string, bypassBgvCheck?: boolean) => 
    apiClient.post(`/api/candidates/${id}/hire`, { bypassBgvCheck }),
  getEventStatus: (id: string) =>
    apiClient.get(`/api/candidates/${id}/event-status`),
  retryEvent: () => apiClient.post("/api/candidates/event/retry"),
  confirmStartDate: (id: string, startDate: string) =>
    apiClient.post(`/api/candidates/${id}/confirm-start-date`, { startDate }),
  getSyncStatus: (id: string) =>
    apiClient.get(`/api/candidates/${id}/sync-status`),
  getBgvStatus: (candidateId: string) =>
    axios.get(`http://localhost:5002/api/cases/bgv-status/${candidateId}`),
  // Move candidate to BGV - sends to Background Verification App
  moveToBgv: (candidate: {
    candidateId: string;
    name: string;
    email: string;
    role: string;
    location: string;
    startDate: string;
  }) => axios.post("http://localhost:5002/api/bgv/candidates", candidate),
};
