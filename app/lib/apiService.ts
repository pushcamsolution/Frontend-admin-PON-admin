import axios, {
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  AxiosError,
} from "axios";
import { removeAuthTokenCookie } from "../store/cookieUtils";
import { store } from "../store/store";
import { clearToken } from "../store/authSlice";

// Define API response structure
export interface ApiResponse<T = any> {
  success?: boolean;
  data?: T;
  message?: string;
  items?: T[];
  [key: string]: any;
}

// Define error response structure
export interface ApiError {
  message: string;
  status?: number;
  data?: any;
}

// Helper function to get locale from current path
const getCurrentLocale = (): string => {
  if (typeof window === "undefined") return "en";

  const pathSegments = window.location.pathname.split("/").filter(Boolean);
  // Check if first segment is a locale (common locales: en, fr, de, ar, etc.)
  const possibleLocales = [
    "en",
    "fr",
    "de",
    "ar",
    "es",
    "it",
    "pt",
    "ru",
    "zh",
    "ja",
    "ko",
  ];
  if (pathSegments.length > 0 && possibleLocales.includes(pathSegments[0])) {
    return pathSegments[0];
  }
  return "en"; // Default locale
};

// Helper function to redirect to login page
const redirectToLogin = (): void => {
  if (typeof window !== "undefined") {
    const locale = getCurrentLocale();
    const currentPath = window.location.pathname;

    const cleanPath =
      currentPath.endsWith("/") && currentPath.length > 1
        ? currentPath.slice(0, -1)
        : currentPath;
    const isHomepage = cleanPath === "/" || cleanPath === `/${locale}`;

    if (isHomepage) {
      window.location.href = `/${locale}`;
    } else {
      const loginUrl = `/${locale}/auth?mode=login&redirect=${encodeURIComponent(currentPath)}`;
      window.location.href = loginUrl;
    }
  }
};

// Helper function to clear auth token completely
const clearStoredAuthToken = (instance: AxiosInstance): void => {
  if (typeof window !== "undefined") {
    // Clear from window storage
    delete (window as any).__API_TOKEN__;
    // Clear from cookie
    removeAuthTokenCookie();
    // Clear from axios defaults
    delete instance.defaults.headers.common["Authorization"];
  }
};

// Centralized error handler
const handleApiError = (
  error: AxiosError,
  instance: AxiosInstance,
): ApiError => {
  let errorMessage = "An unexpected error occurred";
  let status: number | undefined;
  let errorData: any = null;

  if (error.response) {
    // Server responded with error status
    status = error.response.status;
    errorData = error.response.data;

    // Extract error message from response
    if (error.response.data) {
      const data = error.response.data as any;
      errorMessage =
        data.message ||
        data.error ||
        data.errorMessage ||
        `Request failed with status ${status}`;
    } else {
      errorMessage = `Request failed with status ${status}`;
    }

    // Handle specific status codes
    switch (status) {
      case 401:
        errorMessage = errorMessage || "Unauthorized. Please login again.";
        // Clear token and redirect to login on 401
        clearStoredAuthToken(instance);
        // Clear Redux data on 401 error
        if (typeof window !== "undefined") {
          store.dispatch(clearToken());
        }
        // Redirect to login page
        redirectToLogin();
        break;
      case 403:
        errorMessage = errorMessage || "Access forbidden";
        break;
      case 404:
        errorMessage = errorMessage || "Resource not found";
        break;
      case 500:
        errorMessage = errorMessage || "Internal server error";
        break;
      default:
        break;
    }
  } else if (error.request) {
    // Request was made but no response received
    errorMessage = "Network error. Please check your connection.";
  } else {
    // Something else happened
    errorMessage = error.message || "An unexpected error occurred";
  }

  return {
    message: errorMessage,
    status,
    data: errorData,
  };
};

// Create axios instance with default config
const createApiInstance = (): AxiosInstance => {
  // const instance = axios.create({
  //   baseURL: process.env.NEXT_PUBLIC_API_BASE_URL,
  //   timeout: 30000, // 30 seconds
  //   headers: {
  //     "Content-Type": "application/json",
  //     "ngrok-skip-browser-warning": "true",

  //   },

  const instance = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_BASE_URL,
    timeout: 30000,
    headers: {
      "ngrok-skip-browser-warning": "true",
    },
  });

  // Request interceptor - Add auth token if available
  instance.interceptors.request.use(
    (config) => {
      // Token can be set via setAuthToken method or from config
      // If not in headers, try to get from stored token
      if (!config.headers.Authorization && typeof window !== "undefined") {
        // Try to get token from localStorage/sessionStorage or Redux if available
        const storedToken = (window as any).__API_TOKEN__;
        if (storedToken) {
          config.headers.Authorization = `Bearer ${storedToken}`;
        }
      }
      return config;
    },
    (error) => {
      return Promise.reject(error);
    },
  );

  // Response interceptor - Handle errors globally
  instance.interceptors.response.use(
    (response) => {
      return response;
    },
    (error: AxiosError) => {
      // Handle error globally, pass instance for token clearing
      const apiError = handleApiError(error, instance);

      // You can add additional global error handling here
      // e.g., redirect to login on 401, show toast notifications, etc.

      return Promise.reject(apiError);
    },
  );

  return instance;
};

// Create the API instance
const apiInstance = createApiInstance();

// API Service class with methods for different HTTP verbs
class ApiService {
  private api: AxiosInstance;

  constructor(instance: AxiosInstance) {
    this.api = instance;
  }

  /**
   * Set authorization token manually
   * This should be called when token is available (e.g., after login)
   */
  setAuthToken(token: string | null): void {
    if (token) {
      this.api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
      // Store token for interceptor access
      if (typeof window !== "undefined") {
        (window as any).__API_TOKEN__ = token;
      }
    } else {
      delete this.api.defaults.headers.common["Authorization"];
      if (typeof window !== "undefined") {
        delete (window as any).__API_TOKEN__;
      }
    }
  }

  /**
   * Clear authorization token
   */
  clearAuthToken(): void {
    this.setAuthToken(null);
  }

  /**
   * GET request
   * @param url - API endpoint
   * @param config - Axios request config (can include token in headers if needed)
   */
  async get<T = any>(
    url: string,
    config?: AxiosRequestConfig,
  ): Promise<ApiResponse<T>> {
    try {
      const response: AxiosResponse<ApiResponse<T>> = await this.api.get(
        url,
        config,
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * POST request
   * @param url - API endpoint
   * @param data - Request body data
   * @param config - Axios request config (can include token in headers if needed)
   */
  async post<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig,
  ): Promise<ApiResponse<T>> {
    try {
      const response: AxiosResponse<ApiResponse<T>> = await this.api.post(
        url,
        data,
        config,
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * PUT request
   */
  async put<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig,
  ): Promise<ApiResponse<T>> {
    try {
      const response: AxiosResponse<ApiResponse<T>> = await this.api.put(
        url,
        data,
        config,
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * PATCH request
   */
  async patch<T = any>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig,
  ): Promise<ApiResponse<T>> {
    try {
      const response: AxiosResponse<ApiResponse<T>> = await this.api.patch(
        url,
        data,
        config,
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * DELETE request
   */
  async delete<T = any>(
    url: string,
    config?: AxiosRequestConfig,
  ): Promise<ApiResponse<T>> {
    try {
      const response: AxiosResponse<ApiResponse<T>> = await this.api.delete(
        url,
        config,
      );
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get the underlying axios instance for advanced use cases
   */
  getInstance(): AxiosInstance {
    return this.api;
  }
}

// Export singleton instance
export const apiService = new ApiService(apiInstance);

// Export types for use in components
export type { AxiosRequestConfig, AxiosResponse };
