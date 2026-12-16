export interface AuthResponse {
  accessToken: string;
}

export interface RefreshResponse {
  accessToken: string;
}

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

// Category interfaces
export interface CategoryResponse {
  id: number;
  name: string;
  subcategories: SubcategoryResponse[];
  priority: number;
}

export interface SaveCategoryRequest {
  name: string;
  priority: number;
}

export interface UpdateCategoryRequest {
  id: number;
  name: string;
  priority: number;
}

// Subcategory interfaces
export interface SubcategoryResponse {
  id: number;
  name: string;
  categoryId: number;
  priority: number;
}

export interface SaveSubcategoryRequest {
  name: string;
  categoryId: number;
  priority: number;
}

export interface UpdateSubcategoryRequest {
  id: number;
  name: string;
  categoryId: number;
  priority: number;
}

// Unit interfaces
export interface UnitResponse {
  id: number;
  name: string;
  shortName: string;
}

export interface SaveUnitRequest {
  name: string;
  shortName: string;
}

export interface UpdateUnitRequest {
  id: number;
  name: string;
  shortName: string;
}

// MovementType interfaces
export interface MovementTypeResponse {
  id: number;
  name: string;
  movementDirection: "POSITIVE" | "NEGATIVE";
}

export interface SaveMovementTypeRequest {
  name: string;
  movementDirection: "POSITIVE" | "NEGATIVE";
}

export interface UpdateMovementTypeRequest {
  id: number;
  name: string;
  movementDirection: "POSITIVE" | "NEGATIVE";
}

// Product interfaces
export type ProductStockType = "SHARED" | "VARIANT";

export interface ProductResponse {
  id: number;
  name: string;
  description: string;
  imageUrl: string;
  baseUnitId: number;
  subCategoryId: number;
  productStockType: ProductStockType;
  priority: number;
}

export interface ShowcaseItemResponse {
  id: number;
  productId?: number | null;
  productName?: string | null;
  categoryId?: number | null;
  categoryName?: string | null;
  subcategoryId?: number | null;
  subcategoryName?: string | null;
  imageUrl?: string | null;
  mini?: boolean | null;
  priority?: number | null;
}

export interface SaveProductRequest {
  name: string;
  description: string;
  image?: File;
  baseUnitId: number;
  subCategoryId: number;
  productStockType: ProductStockType;
  priority: number;
}

export interface UpdateProductRequest {
  id: number;
  name: string;
  description: string;
  image?: File;
  baseUnitId: number;
  subCategoryId: number;
  productStockType: ProductStockType;
  priority: number;
}

// ProductPrice interfaces
export interface ProductPriceResponse {
  id: number;
  variantId: number;
  variantName: string;
  basePrice: number;
  salePrice: number;
  startDate: string;
  endDate: string;
}

export interface SaveProductPriceRequest {
  variantId: number;
  basePrice: number;
  salePrice: number;
  startDate: string;
  endDate: string;
}

export interface UpdateProductPriceRequest {
  id: number;
  variantId: number;
  basePrice: number;
  salePrice: number;
  startDate: string;
  endDate: string;
}

export interface ProductPriceSearchCriteria {
  productName?: string;
  variantName?: string;
  variantId?: number;
}

// ProductStock interfaces
export interface ProductStockResponse {
  id: number;
  productId: number;
  productName: Text;
  quantity: number;
  productVariantId: number;
  productVariantName: Text;
}

export interface SaveProductStockRequest {
  productId: number;
  quantity: number;
  productVariantId: number;
}

export interface UpdateProductStockRequest {
  id: number;
  productId: number;
  quantity: number;
  productVariantId: number;
}

// ProductVariant interfaces
export interface ProductVariantResponse {
  id: number;
  name: string;
  productId: number;
  productName: string;
  amount: number;
  unitId: number;
  baseUnitAmount: number;
  productStockType: ProductStockType;
}

export interface ProductVariantSearchCriteria {
  name: string;
  productName: string;
  amount: number;
  unitId: number;
  baseUnitAmount: number;
}

export interface SaveProductVariantRequest {
  name: string;
  productId: number;
  amount: string;
  unitId: number;
  baseUnitAmount: string;
}

export interface UpdateProductVariantRequest {
  id: number;
  name: string;
  productId: number;
  amount: string;
  unitId: number;
  baseUnitAmount: string;
}

// StockMovement interfaces
export interface StockMovementResponse {
  id: number;
  productId: number;
  productName: string;
  productVariantId: number;
  productVariantName: string;
  moveAmount: number;
  movementTypeId: number;
}

export interface SaveStockMovementRequest {
  productId: number;
  productVariantId: number;
  moveAmount: number;
  movementTypeId: number;
}

export interface UpdateStockMovementRequest {
  id: number;
  productId: number;
  productVariantId: number;
  moveAmount: number;
  movementTypeId: number;
}

export interface StockMovementSearchCriteria {
  productId?: number;
  productName?: string;
  productVariantId?: number;
  productVariantName?: string;
  movementTypeId?: number;
}

// Order interfaces
export type OrderStatus = "PENDING" | "CONFIRMED" | "SHIPPED" | "DELIVERED" | "CANCELLED";

export interface OrderItemRequest {
  productVariantId: number;
  quantity: number;
  unitPrice: string;
}

export interface OrderItemResponse {
  id: number;
  productVariantId: number;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface OrderRequest {
  userId?: number;
  status: OrderStatus;
  items: OrderItemRequest[];
}

export interface OrderResponse {
  id: number;
  orderDate: string;
  status: OrderStatus;
  items: OrderItemResponse[];
}

// Invoice interfaces
export type InvoiceStatus = "PENDING" | "PAID" | "OVERDUE" | "CANCELLED";

export interface InvoiceItemRequest {
  productVariantId: number;
  quantity: number;
  unitPrice: string;
}

export interface InvoiceItemResponse {
  id: number;
  productVariantId: number;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface InvoiceRequest {
  orderId: number;
  dueDate: string;
  status: InvoiceStatus;
  items: InvoiceItemRequest[];
}

export interface InvoiceResponse {
  id: number;
  userId: number | null;
  orderId: number;
  invoiceDate: string;
  dueDate: string;
  status: InvoiceStatus;
  items: InvoiceItemResponse[];
}

export interface ProductSearchCriteria{
  productName: string;
  productDescription: string;
  categoryId: number;
  subcategoryId: number;
  unitId: number;
  productStockType: ProductStockType;
}

// Store Settings interfaces
export interface StoreSettingsResponse {
  id: number;
  storeName: string;
  logoUrl: string;
  bannerUrl: string;
  darkLogoUrl: string;
  darkBannerUrl: string;
  storeTelephone: string;
  storeEmail: string;
  storeMobile: string;
  storeAddress: string;
  storeTelegramUrl: string;
  storeInstagramUrl: string;
  storeLanguage: string;
  allowNegativeStock: boolean;
}

export interface UpdateStoreSettingsRequest {
  storeName: string;
  logoUrl?: string;
  bannerUrl?: string;
  darkLogoUrl?: string;
  darkBannerUrl?: string;
  storeTelephone?: string;
  storeEmail?: string;
  storeMobile?: string;
  storeAddress?: string;
  storeTelegramUrl?: string;
  storeInstagramUrl?: string;
  storeLanguage?: string;
  allowNegativeStock?: boolean;
}

class ApiService {
  private apiBase: string | null = null;

  constructor() {
    // apiBase will be determined lazily on first API call
  }

  private getApiBase(): string {
    if (this.apiBase) return this.apiBase;

    // Use environment variable if explicitly set
    if (import.meta.env.VITE_API_BASE_URL) {
      this.apiBase = import.meta.env.VITE_API_BASE_URL;
    } else {
      // Intelligently detect backend URL based on current host
      const host = window.location.hostname;
      const isLocalhost = host === 'localhost' || host === '127.0.0.1';
      this.apiBase = isLocalhost ? "http://localhost:8080" : `http://${host}:8080`;
    }

    return this.apiBase;
  }

  /**
   * Convert a backend image URL to a full URL
   */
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

  /**
   * Make an API request with automatic token refresh on 401
   */
  async request<T>(
    endpoint: string,
    options: RequestInit = {},
    retry = true
  ): Promise<T> {
    const token = localStorage.getItem("authToken");

    const isFormData = options.body instanceof FormData;

    const headers: Record<string, string> = {
      ...(!isFormData ? { "Content-Type": "application/json" } : {}),
      ...(options.headers as Record<string, string>),
    };

    // Add Authorization header if token exists
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(`${this.getApiBase()}${endpoint}`, {
      ...options,
      headers,
      credentials: "include", // Send cookies with request
    });

    // If 401 or 403, try to refresh token once
    if ((response.status === 401 || response.status === 403) && retry) {
      console.log("🔄 Access token expired or missing, attempting refresh...");
      const refreshed = await this.refreshToken();
      
      if (refreshed) {
        // Retry original request with new token
        console.log("🔄 Retrying request with new token...");
        return this.request<T>(endpoint, options, false);
      } else {
        // Refresh failed, redirect to login
        console.error("❌ Token refresh failed, redirecting to login");
        localStorage.removeItem("authToken");
        localStorage.removeItem("deviceId");
        window.location.href = "/signin";
        throw new Error("Session expired, please login again");
      }
    }

    if (!response.ok) {
      const errorBody = await response.text().catch(() => "");
      let message = response.statusText;
      if (errorBody) {
        try {
          const errorData = JSON.parse(errorBody);
          message = errorData?.message || message;
        } catch {
          message = errorBody;
        }
      }
      throw new Error(message || `Request failed: ${response.statusText}`);
    }

    // No content (204) or empty body should resolve as void
    if (response.status === 204 || response.headers.get("Content-Length") === "0") {
      return undefined as unknown as T;
    }

    const textBody = await response.text();
    if (!textBody) {
      return undefined as unknown as T;
    }

    return JSON.parse(textBody) as T;
  }

  /**
   * Login with username and password
   */
  async login(username: string, password: string, deviceId: string): Promise<AuthResponse> {
    const userAgent = navigator.userAgent;
    return this.request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        username,
        password,
        deviceId,
        userAgent
      }),
      credentials: 'include',
    });
  }

  /**
   * Validate current token
   */
  async validateToken(): Promise<boolean> {
    try {
      await this.request('/auth/validate', {
        method: 'GET',
      });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Refresh the access token using refresh token from cookies
   */
  private async refreshToken(): Promise<boolean> {
    try {
      console.log("📤 Calling /auth/refresh...");
      const response = await fetch(`${this.getApiBase()}/auth/refresh`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include", // Automatically sends refresh token cookie
      });

      if (!response.ok) {
        console.error("❌ Refresh failed:", response.statusText);
        return false;
      }

      const data: RefreshResponse = await response.json();
      
      if (data.accessToken) {
        console.log("✅ Token refreshed successfully");
        localStorage.setItem("authToken", data.accessToken);
        return true;
      }

      return false;
    } catch (err) {
      console.error("❌ Refresh request error:", err);
      return false;
    }
  }

  // Category API methods
  async getCategories(): Promise<CategoryResponse[]> {
    return this.request<CategoryResponse[]>('/category/all');
  }

  async getCategoryById(id: number): Promise<CategoryResponse> {
    return this.request<CategoryResponse>(`/category/${id}`);
  }

  async saveCategory(request: SaveCategoryRequest): Promise<CategoryResponse> {
    return this.request<CategoryResponse>('/admin/category/save', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async updateCategory(request: UpdateCategoryRequest): Promise<CategoryResponse> {
    return this.request<CategoryResponse>('/admin/category/update', {
      method: 'PUT',
      body: JSON.stringify(request),
    });
  }

  async deleteCategory(id: number): Promise<void> {
    return this.request<void>(`/admin/category/${id}`, {
      method: 'DELETE',
    });
  }

  // Subcategory API methods
  async getSubcategories(): Promise<SubcategoryResponse[]> {
    return this.request<SubcategoryResponse[]>('/subcategory/all');
  }

  async getSubcategoryById(id: number): Promise<SubcategoryResponse> {
    return this.request<SubcategoryResponse>(`/subcategory/${id}`);
  }

  async saveSubcategory(request: SaveSubcategoryRequest): Promise<SubcategoryResponse> {
    return this.request<SubcategoryResponse>('/admin/subcategory/save', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async updateSubcategory(request: UpdateSubcategoryRequest): Promise<SubcategoryResponse> {
    return this.request<SubcategoryResponse>('/admin/subcategory/update', {
      method: 'PUT',
      body: JSON.stringify(request),
    });
  }

  async deleteSubcategory(id: number): Promise<void> {
    return this.request<void>(`/admin/subcategory/${id}`, {
      method: 'DELETE',
    });
  }

  // Unit API methods
  async getUnits(): Promise<UnitResponse[]> {
    return this.request<UnitResponse[]>('/unit/all');
  }

  async getUnitById(id: number): Promise<UnitResponse> {
    return this.request<UnitResponse>(`/unit/${id}`);
  }

  async saveUnit(request: SaveUnitRequest): Promise<UnitResponse> {
    return this.request<UnitResponse>('/admin/unit/save', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async updateUnit(request: UpdateUnitRequest): Promise<UnitResponse> {
    return this.request<UnitResponse>('/admin/unit/update', {
      method: 'PUT',
      body: JSON.stringify(request),
    });
  }

  async deleteUnit(id: number): Promise<void> {
    return this.request<void>(`/admin/unit/${id}`, {
      method: 'DELETE',
    });
  }

  // MovementType API methods
  async getMovementTypes(): Promise<MovementTypeResponse[]> {
    return this.request<MovementTypeResponse[]>('/movement-type/all');
  }

  async getMovementTypeById(id: number): Promise<MovementTypeResponse> {
    return this.request<MovementTypeResponse>(`/movement-type/${id}`);
  }

  async saveMovementType(request: SaveMovementTypeRequest): Promise<MovementTypeResponse> {
    return this.request<MovementTypeResponse>('/admin/movement-type/save', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async updateMovementType(request: UpdateMovementTypeRequest): Promise<MovementTypeResponse> {
    return this.request<MovementTypeResponse>('/admin/movement-type/update', {
      method: 'PUT',
      body: JSON.stringify(request),
    });
  }

  async deleteMovementType(id: number): Promise<void> {
    return this.request<void>(`/admin/movement-type/${id}`, {
      method: 'DELETE',
    });
  }

  // Product API methods
  async getProducts(): Promise<ProductResponse[]> {
    return this.request<ProductResponse[]>('/product/all');
  }

  async getProductById(id: number): Promise<ProductResponse> {
    return this.request<ProductResponse>(`/product/${id}`);
  }

  async saveProduct(form: FormData): Promise<ProductResponse> {
    return this.request<ProductResponse>('/admin/product/save', {
      method: 'POST',
      body: form,
    });
  }

  async updateProduct(form: FormData): Promise<ProductResponse> {
    return this.request<ProductResponse>('/admin/product/update', {
      method: 'PUT',
      body: form,
    });
  }

  async deleteProduct(id: number): Promise<void> {
    return this.request<void>(`/admin/product/${id}`, {
      method: 'DELETE',
    });
  }

  async getShowcaseItems(): Promise<ShowcaseItemResponse[]> {
    return this.request<ShowcaseItemResponse[]>('/showcase-item/all');
  }

  async getShowcaseItemById(id: number): Promise<ShowcaseItemResponse> {
    return this.request<ShowcaseItemResponse>(`/showcase-item/${id}`);
  }

  async searchShowcaseItems(
    criteria: {
      productName?: string;
      categoryName?: string;
      subcategoryName?: string;
      mini?: boolean;
    },
    page: number,
    pageSize: number
  ): Promise<Page<ShowcaseItemResponse>> {
    const query = new URLSearchParams();
    if (criteria.productName) query.append('productName', criteria.productName);
    if (criteria.categoryName) query.append('categoryName', criteria.categoryName);
    if (criteria.subcategoryName) query.append('subcategoryName', criteria.subcategoryName);
    if (criteria.mini !== undefined) query.append('mini', String(criteria.mini));
    query.append('page', String(page));
    query.append('size', String(pageSize));
    return this.request<Page<ShowcaseItemResponse>>(
      `/showcase-item/search?${query.toString()}`
    );
  }

  async saveShowcaseItem(form: FormData): Promise<ShowcaseItemResponse> {
    return this.request<ShowcaseItemResponse>('/admin/showcase-item/save', {
      method: 'POST',
      body: form,
    });
  }

  async updateShowcaseItem(form: FormData): Promise<ShowcaseItemResponse> {
    return this.request<ShowcaseItemResponse>('/admin/showcase-item/update', {
      method: 'PUT',
      body: form,
    });
  }

  async deleteShowcaseItem(id: number): Promise<void> {
    return this.request<void>(`/admin/showcase-item/${id}`, {
      method: 'DELETE',
    });
  }

  async getProductsByStockType(stockType: ProductStockType): Promise<ProductResponse[]> {
    return this.request<ProductResponse[]>(
      `/product/findByType?stockType=${stockType}`
    );
  }

  async searchProduct(
    criteria: ProductSearchCriteria,
    page: number,
    size: number
  ): Promise<Page<ProductResponse>> {

    const params = new URLSearchParams();

    Object.entries(criteria).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.append(key, String(value));
      }
    });

    params.append("page", String(page));
    params.append("size", String(size));

    return this.request<Page<ProductResponse>>(
      `/product/search?${params.toString()}`,
      {
        method: "GET",
      }
    );
  }

  // ProductPrice API methods
  async getProductPrices(): Promise<ProductPriceResponse[]> {
    return this.request<ProductPriceResponse[]>('/product-price/all');
  }

  async getProductPriceById(id: number): Promise<ProductPriceResponse> {
    return this.request<ProductPriceResponse>(`/product-price/${id}`);
  }

  async saveProductPrice(request: SaveProductPriceRequest): Promise<ProductPriceResponse> {
    return this.request<ProductPriceResponse>('/admin/product-price/save', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async updateProductPrice(request: UpdateProductPriceRequest): Promise<ProductPriceResponse> {
    return this.request<ProductPriceResponse>('/admin/product-price/update', {
      method: 'PUT',
      body: JSON.stringify(request),
    });
  }

  async deleteProductPrice(id: number): Promise<void> {
    return this.request<void>(`/admin/product-price/${id}`, {
      method: 'DELETE',
    });
  }

  async searchProductPrice(
    criteria: ProductPriceSearchCriteria,
    page: number,
    size: number
  ): Promise<Page<ProductPriceResponse>> {
    const params = new URLSearchParams();

    Object.entries(criteria).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.append(key, String(value));
      }
    });

    params.append("page", String(page));
    params.append("size", String(size));

    return this.request<Page<ProductPriceResponse>>(
      `/product-price/search?${params.toString()}`,
      {
        method: "GET",
      }
    );
  }

  // ProductStock API methods
  async getProductStocks(): Promise<ProductStockResponse[]> {
    return this.request<ProductStockResponse[]>('/product-stock/all');
  }

  async getProductStockById(id: number): Promise<ProductStockResponse> {
    return this.request<ProductStockResponse>(`/product-stock/${id}`);
  }

  async saveProductStock(request: SaveProductStockRequest): Promise<ProductStockResponse> {
    return this.request<ProductStockResponse>('/admin/product-stock/save', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async updateProductStock(request: UpdateProductStockRequest): Promise<ProductStockResponse> {
    return this.request<ProductStockResponse>('/admin/product-stock/update', {
      method: 'PUT',
      body: JSON.stringify(request),
    });
  }


  async productStockSearch(productName: string,
    productVariantName: string,
    page: number,
    size: number): Promise<Page<ProductStockResponse>> {
    const params = new URLSearchParams();

    if (productName) params.append("productName", productName);
    if (productVariantName) params.append("productVariantName", productVariantName);
    params.append("page", String(page));
    params.append("size", String(size));


    return this.request<Page<ProductStockResponse>>(
      `/product-stock/search?${params.toString()}`,
      {
        method: "GET",
      }
    )
  }
 

  // ProductVariant API methods
  async getProductVariants(): Promise<ProductVariantResponse[]> {
    return this.request<ProductVariantResponse[]>('/product-variant/all');
  }

  async getProductVariantById(id: number): Promise<ProductVariantResponse> {
    return this.request<ProductVariantResponse>(`/product-variant/${id}`);
  }

  async saveProductVariant(request: SaveProductVariantRequest): Promise<ProductVariantResponse> {
    return this.request<ProductVariantResponse>('/admin/product-variant/save', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async updateProductVariant(request: UpdateProductVariantRequest): Promise<ProductVariantResponse> {
    return this.request<ProductVariantResponse>('/admin/product-variant/update', {
      method: 'PUT',
      body: JSON.stringify(request),
    });
  }

  async deleteProductVariant(id: number): Promise<void> {
    return this.request<void>(`/admin/product-variant/${id}`, {
      method: 'DELETE',
    });
  }

  async getProductVariantsByProductStockType(stockType: ProductStockType): Promise<ProductVariantResponse[]> {
    return this.request<ProductVariantResponse[]>(
      `/product-variant/findByProductStockType?stockType=${stockType}`
    );
  }

  async searchProductVariant(
    criteria: ProductVariantSearchCriteria,
    page: number,
    size: number
  ): Promise<Page<ProductVariantResponse>> {

    const params = new URLSearchParams();

    Object.entries(criteria).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.append(key, String(value));
      }
    });

    params.append("page", String(page));
    params.append("size", String(size));

    return this.request<Page<ProductVariantResponse>>(
      `/product-variant/search?${params.toString()}`,
      {
        method: "GET",
      }
    );
  }

  // StockMovement API methods
  async getStockMovements(): Promise<StockMovementResponse[]> {
    return this.request<StockMovementResponse[]>('/stock-movement/all');
  }

  async getStockMovementById(id: number): Promise<StockMovementResponse> {
    return this.request<StockMovementResponse>(`/stock-movement/${id}`);
  }

  async saveStockMovement(request: SaveStockMovementRequest): Promise<StockMovementResponse> {
    return this.request<StockMovementResponse>('/admin/stock-movement/save', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async updateStockMovement(request: UpdateStockMovementRequest): Promise<StockMovementResponse> {
    return this.request<StockMovementResponse>('/admin/stock-movement/update', {
      method: 'PUT',
      body: JSON.stringify(request),
    });
  }

  async deleteStockMovement(id: number): Promise<void> {
    return this.request<void>(`/admin/stock-movement/${id}`, {
      method: 'DELETE',
    });
  }

  async searchStockMovement(
    criteria: StockMovementSearchCriteria,
    page: number,
    size: number
  ): Promise<Page<StockMovementResponse>> {
    const params = new URLSearchParams();

    Object.entries(criteria).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.append(key, String(value));
      }
    });

    params.append("page", String(page));
    params.append("size", String(size));

    return this.request<Page<StockMovementResponse>>(
      `/stock-movement/search?${params.toString()}`,
      {
        method: "GET",
      }
    );
  }

  // Order API methods
  async getOrders(): Promise<OrderResponse[]> {
    return this.request<OrderResponse[]>('/admin/order/all');
  }

  async getOrderById(id: number): Promise<OrderResponse> {
    return this.request<OrderResponse>(`/admin/order/${id}`);
  }

  async saveOrder(request: OrderRequest): Promise<OrderResponse> {
    return this.request<OrderResponse>('/admin/order/save', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async updateOrder(id: number, request: OrderRequest): Promise<OrderResponse> {
    return this.request<OrderResponse>(`/admin/order/update?id=${id}`, {
      method: 'PUT',
      body: JSON.stringify(request),
    });
  }

  async deleteOrder(id: number): Promise<void> {
    return this.request<void>(`/admin/order/${id}`, {
      method: 'DELETE',
    });
  }

  async cancelOrder(id: number): Promise<OrderResponse> {
    return this.request<OrderResponse>(`/admin/order/${id}/cancel`, {
      method: 'PUT',
    });
  }

  async nextOrderStatus(id: number): Promise<OrderResponse> {
    return this.request<OrderResponse>(`/admin/order/${id}/next-status`, {
      method: 'PUT',
    });
  }

  // Invoice API methods
  async getInvoices(): Promise<InvoiceResponse[]> {
    return this.request<InvoiceResponse[]>('/admin/invoice/all');
  }

  async getInvoiceById(id: number): Promise<InvoiceResponse> {
    return this.request<InvoiceResponse>(`/admin/invoice/${id}`);
  }

  async saveInvoice(request: InvoiceRequest): Promise<InvoiceResponse> {
    return this.request<InvoiceResponse>('/admin/invoice/save', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async updateInvoice(id: number, request: InvoiceRequest): Promise<InvoiceResponse> {
    return this.request<InvoiceResponse>(`/admin/invoice/update?id=${id}`, {
      method: 'PUT',
      body: JSON.stringify(request),
    });
  }

  async deleteInvoice(id: number): Promise<void> {
    return this.request<void>(`/admin/invoice/${id}`, {
      method: 'DELETE',
    });
  }

  async cancelInvoice(id: number): Promise<InvoiceResponse> {
    return this.request<InvoiceResponse>(`/admin/invoice/${id}/cancel`, {
      method: 'PUT',
    });
  }

  // StoreSettings API methods
  async loadStoreSettings(): Promise<StoreSettingsResponse> {
    return this.request<StoreSettingsResponse>('/store-settings/load');
  }

  async updateStoreSettings(form: FormData): Promise<StoreSettingsResponse> {
    return this.request<StoreSettingsResponse>('/admin/store-settings/update', {
      method: 'POST',
      body: form,
    });
  }
}

export const apiService = new ApiService();
