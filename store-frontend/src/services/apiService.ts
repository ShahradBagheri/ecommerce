import {
  LoginRequest,
  SignupRequest,
  AuthResponse,
  RefreshResponse,
  ProductResponse,
  ProductSearchCriteria,
  CategoryResponse,
  SubcategoryResponse,
  ShowcaseItemResponse,
  ShowcaseItemSearchCriteria,
  StoreSettings,
  AddCartItemRequest,
  CartResponse,
  Page,
  Pageable,
  ProductCardFilter,
  ProductCardResponse
} from '../types/api'

const getApiBaseUrl = () => {
  // Use environment variable if explicitly set
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL;
  }
  // Intelligently detect backend URL based on current host
  const host = window.location.hostname;
  const isLocalhost = host === 'localhost' || host === '127.0.0.1';
  return isLocalhost ? "http://localhost:8080" : `http://${host}:8080`;
};

class ApiService {
  private apiBase: string | null = null;
  private readonly publicEndpointPrefixes = [
    '/auth/login',
    '/auth/signup',
    '/auth/store/login',
    '/auth/store/signup',
    '/auth/refresh',
    '/category/',
    '/subcategory/',
    '/product/',
    '/unit/',
    '/uploads/',
    '/product-price/',
    '/product-variant/',
    '/product-stock/',
    '/stock-movement/',
    '/store-settings/',
    '/showcase-item/'
  ];

  constructor() {
    // apiBase will be determined lazily on first API call
  }

  private getApiBase(): string | null {
    if (!this.apiBase) {
      this.apiBase = getApiBaseUrl();
    }
    return this.apiBase;
  }

  private shouldAttachAuthHeader(endpoint: string): boolean {
    return !this.publicEndpointPrefixes.some((prefix) => endpoint.startsWith(prefix));
  }

  async request<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.getApiBase()}${endpoint}`;
    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    // Add authorization header if token exists
    const token = localStorage.getItem('authToken');
    if (token && this.shouldAttachAuthHeader(endpoint)) {
      (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
    }

    const response = await fetch(url, config);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return response.json();
  }

  // Authentication
  async login(credentials: LoginRequest): Promise<AuthResponse> {
    const response = await fetch(`${this.getApiBase()}/auth/store/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(credentials),
    });

    if (!response.ok) {
      throw new Error(await this.extractErrorMessage(response, `Login failed: ${response.status}`));
    }

    const data: AuthResponse = await response.json();
    if (data.accessToken) {
      localStorage.setItem('authToken', data.accessToken);
    }
    return data;
  }

  async signup(userData: SignupRequest): Promise<AuthResponse> {
    const response = await fetch(`${this.getApiBase()}/auth/store/signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(userData),
    });

    if (!response.ok) {
      throw new Error(await this.extractErrorMessage(response, `Signup failed: ${response.status}`));
    }

    const data: AuthResponse = await response.json();
    if (data.accessToken) {
      localStorage.setItem('authToken', data.accessToken);
    }
    return data;
  }

  async refreshToken(): Promise<RefreshResponse> {
    const response = await fetch(`${this.getApiBase()}/auth/refresh`, {
      method: 'POST',
      credentials: 'include', // Include cookies for refresh token
    });

    if (!response.ok) {
      throw new Error(`Token refresh failed: ${response.status}`);
    }

    const data: RefreshResponse = await response.json();
    if (data.accessToken) {
      localStorage.setItem('authToken', data.accessToken);
    }
    return data;
  }

  async logout(): Promise<void> {
    const token = localStorage.getItem('authToken');
    if (token) {
      try {
        await fetch(`${this.getApiBase()}/auth/logout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });
      } catch (error) {
        console.error('Logout request failed:', error);
      }
    }
    localStorage.removeItem('authToken');
  }

  // Products
  async getProducts(): Promise<ProductResponse[]> {
    return this.request<ProductResponse[]>('/product/all');
  }

  async getProductById(id: number): Promise<ProductResponse> {
    return this.request<ProductResponse>(`/product/${id}`);
  }

  async searchProducts(criteria: ProductSearchCriteria, pageable: Pageable = {}): Promise<Page<ProductResponse>> {
    const params = new URLSearchParams();

    // Add search criteria
    if (criteria) {
      Object.entries(criteria).forEach(([key, value]) => {
        if (value !== null && value !== undefined && value !== '') {
          params.append(key, value.toString());
        }
      });
    }

    // Add pagination
    if (pageable.page !== undefined) params.append('page', pageable.page.toString());
    if (pageable.size !== undefined) params.append('size', pageable.size.toString());
    if (pageable.sort) params.append('sort', pageable.sort);

    return this.request<Page<ProductResponse>>(`/product/search?${params.toString()}`);
  }

  async getProductsByType(stockType: string): Promise<ProductResponse[]> {
    return this.request<ProductResponse[]>(`/product/findByType?stockType=${stockType}`);
  }

  async getProductCards(productCardFilter: ProductCardFilter, pageable: Pageable = {}): Promise<Page<ProductCardResponse>> {
    const params = new URLSearchParams();
      if (productCardFilter) {
        Object.entries(productCardFilter).forEach(([key, value]) => {
          if (value !== null && value !== undefined && value !== '') {
            params.append(key, value.toString());
          }
      });
    }

    if (pageable.page !== undefined) params.append('page', pageable.page.toString());
    if (pageable.size !== undefined) params.append('size', pageable.size.toString());
    return this.request<Page<ProductCardResponse>>(`/product/card?${params.toString()}`);
  }

  async getTop10NewProductCards(): Promise<Page<ProductCardResponse>> {
    return this.request<Page<ProductCardResponse>>(`/product/card/new?page=0&size=10`);
  }

  async getTop10SellerProductCards(): Promise<Page<ProductCardResponse>> {
    return this.request<Page<ProductCardResponse>>(`/product/card/topSellers?page=0&size=10`);
  }

  async getTop10ProductsInSubcategory(subcategoryId: number): Promise<Page<ProductCardResponse>> {
    return this.request<Page<ProductCardResponse>>(`/product/card?subcategoryId=${subcategoryId}&page=0&size=10`);
  }

  // Categories
  async getCategories(): Promise<CategoryResponse[]> {
    return this.request<CategoryResponse[]>('/category/all');
  }

  async getCategoryById(id: number): Promise<CategoryResponse> {
    return this.request<CategoryResponse>(`/category/${id}`);
  }

  // Subcategories
  async getSubcategories(): Promise<SubcategoryResponse[]> {
    return this.request<SubcategoryResponse[]>('/subcategory/all');
  }

  async getSubcategoryById(id: number): Promise<SubcategoryResponse> {
    return this.request<SubcategoryResponse>(`/subcategory/${id}`);
  }

  // Showcase Items
  async getShowcaseItems(mini: boolean | null = null): Promise<ShowcaseItemResponse[]> {
    const endpoint = mini !== null ? `/showcase-item/mini/${mini}` : '/showcase-item/all';
    return this.request<ShowcaseItemResponse[]>(endpoint);
  }

  async getShowcaseItemById(id: number): Promise<ShowcaseItemResponse> {
    return this.request<ShowcaseItemResponse>(`/showcase-item/${id}`);
  }

  async searchShowcaseItems(criteria: ShowcaseItemSearchCriteria, pageable: Pageable = {}): Promise<Page<ShowcaseItemResponse>> {
    const params = new URLSearchParams();

    if (criteria) {
      Object.entries(criteria).forEach(([key, value]) => {
        if (value !== null && value !== undefined && value !== '') {
          params.append(key, value.toString());
        }
      });
    }

    if (pageable.page !== undefined) params.append('page', pageable.page.toString());
    if (pageable.size !== undefined) params.append('size', pageable.size.toString());
    if (pageable.sort) params.append('sort', pageable.sort);

    return this.request<Page<ShowcaseItemResponse>>(`/showcase-item/search?${params.toString()}`);
  }

  // Store Settings
  async getStoreSettings(): Promise<StoreSettings> {
    return this.request<StoreSettings>('/store-settings/load');
  }

  // Cart
  async addToCart(cartItem: AddCartItemRequest): Promise<CartResponse> {
    return this.request<CartResponse>('/cart/add', {
      method: 'POST',
      body: JSON.stringify(cartItem),
    });
  }

  async getCart(username: string): Promise<CartResponse> {
    return this.request<CartResponse>(`/cart/${username}`);
  }

  async updateCartItem(cartItemId: number, quantity: number): Promise<CartResponse> {
    return this.request<CartResponse>(`/cart/item/${cartItemId}?quantity=${quantity}`, {
      method: 'PUT',
    });
  }

  async removeCartItem(cartItemId: number): Promise<CartResponse> {
    return this.request<CartResponse>(`/cart/item/${cartItemId}`, {
      method: 'DELETE',
    });
  }

  async clearCart(username: string): Promise<CartResponse> {
    return this.request<CartResponse>(`/cart/${username}/clear`, {
      method: 'DELETE',
    });
  }

  // Utility methods
  isAuthenticated(): boolean {
    return !!localStorage.getItem('authToken');
  }

  getToken(): string | null {
    return localStorage.getItem('authToken');
  }

  setToken(token: string): void {
    localStorage.setItem('authToken', token);
  }

  clearToken(): void {
    localStorage.removeItem('authToken');
  }

  private async extractErrorMessage(response: Response, fallback: string): Promise<string> {
    try {
      const data = await response.json() as { message?: string };
      return data.message || fallback;
    } catch {
      return fallback;
    }
  }

  getImageUrl(imageUrl: string): string {
    if (!imageUrl) return "";

    // If it's already a full URL, return as is
    if (imageUrl.startsWith("http")) return imageUrl;

    // If it starts with /uploads/, prepend the apiBase
    if (imageUrl.startsWith("/uploads/")) {
      return `${this.getApiBase()}${imageUrl}`;
    }

    // Otherwise, assume it's a relative path and prepend apiBase
    return `${this.getApiBase()}/${imageUrl}`;
  }
}

const apiService = new ApiService();
export default apiService;
