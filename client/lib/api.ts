const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

interface ApiResponse<T = Record<string, unknown>> {
  success: boolean;
  message: string;
  data?: T;
}

class ApiClient {
  private baseURL: string;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    try {
      const url = `${this.baseURL}${endpoint}`;

      const config: RequestInit = {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        credentials: 'include', // Include cookies in requests
        ...options,
      };

      const response = await fetch(url, config);
      const responseData: ApiResponse<T> = await response.json();

      // Return the response as-is since it already has the correct format
      return responseData;
    } catch (error) {
      // Return error format for network issues
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Network error occurred',
      };
    }
  }

  // Auth endpoints
  async register(userData: { name: string; email: string; password: string }) {
    const result = await this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    return result;
  }

  async login(credentials: { email: string; password: string }) {
    const result = await this.request<{
      user: {
        id: string;
        name: string;
        email: string;
        isVerified: boolean;
        createdAt: string;
      };
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });

    // Token is now automatically set in httpOnly cookie by server
    return result;
  }

  async logout() {
    const result = await this.request('/auth/logout', {
      method: 'POST',
    });

    // Cookie is automatically cleared by server
    return result;
  }

  async getProfile() {
    return this.request('/auth/profile');
  }

  async verifyEmail(code: string) {
    return this.request(`/auth/verify-email?code=${code}`);
  }

  // Health check
  async healthCheck() {
    return this.request('/health');
  }
}

export const apiClient = new ApiClient(API_BASE_URL);
export default apiClient;
