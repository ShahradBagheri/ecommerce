class ApiService {
  publicEndpointPrefixes = [
    '/auth/login',
    '/auth/signup',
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

  getApiBase() {
    if (!this.apiBase) {
      // Use environment variable if explicitly set
      if (import.meta.env.VITE_API_BASE_URL) {
        this.apiBase = import.meta.env.VITE_API_BASE_URL;
      } else {
        // Intelligently detect backend URL based on current host
        const host = window.location.hostname;
        const isLocalhost = host === 'localhost' || host === '127.0.0.1';
        this.apiBase = isLocalhost ? "http://localhost:8080" : `http://${host}:8080`;
      }
    }
    return this.apiBase;
  }

  shouldAttachAuthHeader(endpoint) {
    return !this.publicEndpointPrefixes.some((prefix) => endpoint.startsWith(prefix));
  }

  async request(endpoint, options = {}) {
    const url = `${this.getApiBase()}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    // Add authorization header if token exists
    const token = localStorage.getItem('authToken');
    if (token && this.shouldAttachAuthHeader(endpoint)) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, config);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error(`API request failed: ${url}`, error);
      throw error;
    }
  }

  // Authentication
  async login(credentials) {
    const response = await fetch(`${this.getApiBase()}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(credentials),
    });

    if (!response.ok) {
      throw new Error(`Login failed: ${response.status}`);
    }

    const data = await response.json();
    if (data.accessToken) {
      localStorage.setItem('authToken', data.accessToken);
    }
    return data;
  }

  async signup(userData) {
    const response = await fetch(`${this.getApiBase()}/auth/signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(userData),
    });

    if (!response.ok) {
      throw new Error(`Signup failed: ${response.status}`);
    }

    const data = await response.json();
    if (data.accessToken) {
      localStorage.setItem('authToken', data.accessToken);
    }
    return data;
  }

  async refreshToken() {
    const response = await fetch(`${this.getApiBase()}/auth/refresh`, {
      method: 'POST',
      credentials: 'include', // Include cookies for refresh token
    });

    if (!response.ok) {
      throw new Error(`Token refresh failed: ${response.status}`);
    }

    const data = await response.json();
    if (data.accessToken) {
      localStorage.setItem('authToken', data.accessToken);
    }
    return data;
  }

  async logout() {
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
  async getProducts() {
    return this.request('/product/all');
  }

  async getProductById(id) {
    return this.request(`/product/${id}`);
  }

  async searchProducts(criteria, pageable = {}) {
    const params = new URLSearchParams();

    // Add search criteria
    if (criteria) {
      Object.entries(criteria).forEach(([key, value]) => {
        if (value !== null && value !== undefined && value !== '') {
          params.append(key, value);
        }
      });
    }

    // Add pagination
    if (pageable.page !== undefined) params.append('page', pageable.page);
    if (pageable.size !== undefined) params.append('size', pageable.size);
    if (pageable.sort) params.append('sort', pageable.sort);

    return this.request(`/product/search?${params.toString()}`);
  }

  async getProductsByType(stockType) {
    return this.request(`/product/findByType?stockType=${stockType}`);
  }

  // Categories
  async getCategories() {
    return this.request('/category/all');
  }

  async getCategoryById(id) {
    return this.request(`/category/${id}`);
  }

  // Subcategories
  async getSubcategories() {
    return this.request('/subcategory/all');
  }

  async getSubcategoryById(id) {
    return this.request(`/subcategory/${id}`);
  }

  // Showcase Items
  async getShowcaseItems(mini = null) {
    const endpoint = mini !== null ? `/showcase-item/mini/${mini}` : '/showcase-item/all';
    return this.request(endpoint);
  }

  async getShowcaseItemById(id) {
    return this.request(`/showcase-item/${id}`);
  }

  async searchShowcaseItems(criteria, pageable = {}) {
    const params = new URLSearchParams();

    if (criteria) {
      Object.entries(criteria).forEach(([key, value]) => {
        if (value !== null && value !== undefined && value !== '') {
          params.append(key, value);
        }
      });
    }

    if (pageable.page !== undefined) params.append('page', pageable.page);
    if (pageable.size !== undefined) params.append('size', pageable.size);
    if (pageable.sort) params.append('sort', pageable.sort);

    return this.request(`/showcase-item/search?${params.toString()}`);
  }

  // Store Settings
  async getStoreSettings() {
    return this.request('/store-settings/load');
  }

  // Cart
  async addToCart(cartItem) {
    return this.request('/cart/add', {
      method: 'POST',
      body: JSON.stringify(cartItem),
    });
  }

  async getCart(username) {
    return this.request(`/cart/${username}`);
  }

  async updateCartItem(cartItemId, quantity) {
    return this.request(`/cart/item/${cartItemId}?quantity=${quantity}`, {
      method: 'PUT',
    });
  }

  async removeCartItem(cartItemId) {
    return this.request(`/cart/item/${cartItemId}`, {
      method: 'DELETE',
    });
  }

  async clearCart(username) {
    return this.request(`/cart/${username}/clear`, {
      method: 'DELETE',
    });
  }

  // Utility methods
  isAuthenticated() {
    return !!localStorage.getItem('authToken');
  }

  getToken() {
    return localStorage.getItem('authToken');
  }

  setToken(token) {
    localStorage.setItem('authToken', token);
  }

  clearToken() {
    localStorage.removeItem('authToken');
  }

  getImageUrl(imageUrl) {
    if (!imageUrl) return "";

    // If it's already a full URL, return as is
    if (imageUrl.startsWith("http")) return imageUrl;

    // If it already starts with /uploads/, just prepend the base URL
    if (imageUrl.startsWith("/uploads/")) {
      return `${this.getApiBase()}${imageUrl}`;
    }

    // Otherwise, assume it's just the filename and construct the full path
    return `${this.getApiBase()}/uploads/${imageUrl}`;
  }
}

const apiService = new ApiService();
export default apiService;
