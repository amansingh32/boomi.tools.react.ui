import axios from "axios";

class ApiService {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.axiosInstance = axios.create({
      baseURL: baseUrl,
      timeout: 60000, // 60 seconds timeout
    });

    // Request interceptor for logging
    this.axiosInstance.interceptors.request.use(
      (config) => {
        console.log(
          `API Request: ${config.method?.toUpperCase()} ${config.url}`
        );
        return config;
      },
      (error) => {
        console.error(`API Request Error:`, error);
        return Promise.reject(error);
      }
    );

    // Response interceptor for error handling
    this.axiosInstance.interceptors.response.use(
      (response) => {
        return response;
      },
      (error) => {
        console.error(`API Response Error:`, error);
        return Promise.reject(error);
      }
    );
  }

  // Generic GET request
  async get(endpoint, params = {}) {
    try {
      const response = await this.axiosInstance.get(endpoint, { params });
      return {
        success: true,
        data: response.data,
        status: response.status,
      };
    } catch (error) {
      return {
        success: false,
        error:
          error.response?.data?.message || error.message || "Request failed",
        status: error.response?.status || 500,
      };
    }
  }

  // Generic POST request
  async post(endpoint, data = {}) {
    try {
      const response = await this.axiosInstance.post(endpoint, data);
      return {
        success: true,
        data: response.data,
        status: response.status,
      };
    } catch (error) {
      return {
        success: false,
        error:
          error.response?.data?.message || error.message || "Request failed",
        status: error.response?.status || 500,
      };
    }
  }

  // Generic PUT request
  async put(endpoint, data = {}) {
    try {
      const response = await this.axiosInstance.put(endpoint, data);
      return {
        success: true,
        data: response.data,
        status: response.status,
      };
    } catch (error) {
      return {
        success: false,
        error:
          error.response?.data?.message || error.message || "Request failed",
        status: error.response?.status || 500,
      };
    }
  }

  // Generic DELETE request
  async delete(endpoint) {
    try {
      const response = await this.axiosInstance.delete(endpoint);
      return {
        success: true,
        data: response.data,
        status: response.status,
      };
    } catch (error) {
      return {
        success: false,
        error:
          error.response?.data?.message || error.message || "Request failed",
        status: error.response?.status || 500,
      };
    }
  }

  // Update base URL if needed
  updateBaseUrl(newBaseUrl) {
    this.baseUrl = newBaseUrl;
    this.axiosInstance.defaults.baseURL = newBaseUrl;
  }

  // Get current base URL
  getBaseUrl() {
    return this.baseUrl;
  }
}

export default ApiService;
