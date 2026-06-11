// API Response Types
export interface ApiResponse<T> {
  data: T;
  message?: string;
  success: boolean;
}

// Authentication Types
export interface LoginRequest {
  identifier: string;
  password: string;
  deviceId?: string;
  userAgent: string;
}

export interface SignupRequest {
  phoneNumber: string;
  password: string;
  email?: string;
  address?: string;
  userAgent: string;
}

export interface AuthUser {
  id: string | number;
  username?: string;
  email?: string;
  phoneNumber?: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken?: string;
  user?: AuthUser;
}

export interface RefreshResponse {
  accessToken: string;
}

export interface User {
  id: string;
  email?: string;
  name: string;
  phoneNumber?: string;
}

// Product Types
export interface ProductResponse {
  id: number;
  name: string;
  description?: string;
  price: number;
  imageUrl?: string;
  category?: CategoryResponse;
  subcategory?: SubcategoryResponse;
  stockType: ProductStockType;
  variants?: ProductVariantResponse[];
  createdAt: string;
  updatedAt: string;
}

export interface ProductSearchCriteria {
  name?: string;
  categoryId?: number;
  subcategoryId?: number;
  minPrice?: number;
  maxPrice?: number;
  stockType?: ProductStockType;
}

export enum ProductStockType {
  IN_STOCK = 'IN_STOCK',
  OUT_OF_STOCK = 'OUT_OF_STOCK',
  LIMITED = 'LIMITED'
}

export interface ProductVariantResponse {
  id: number;
  name: string;
  value: string;
  price: number;
  stock: number;
}

export interface ProductCardResponse {
  productId: number;
  productName: string;
  productImageUrl: string;
  basePrice: number;
  salePrice: number | null;
  discountPercentage: number;
  hasStock: boolean;
}

export enum ProductSortType {
    NEW = 'NEW',
    TOP_SELLERS = 'TOP_SELLERS',
    DEFAUL = 'DEFAUL',
}

export interface ProductCardFilter {
  name?: string;
  subcategoryId?: number;
  categoryId?: number;
  productSortType?: ProductSortType;
}

// Category Types
export interface CategoryResponse {
  id: number;
  name: string;
  subcategories?: SubcategoryResponse[];
  priority: number;
}

// Subcategory Types
export interface SubcategoryResponse {
  id: number;
  name: string;
  categoryId: number;
  priority: number;
}

// Showcase Item Types
export interface ShowcaseItemResponse {
  id: number;
  product?: ProductResponse;
  category?: CategoryResponse;
  subcategory?: SubcategoryResponse;
  imageUrl: string;
  mini: boolean;
  priority: number;
  createdAt: string;
  updatedAt: string;
}

export interface ShowcaseItemSearchCriteria {
  productName?: string;
  categoryName?: string;
  subcategoryName?: string;
  mini?: boolean;
}

// Store Settings Types
export interface StoreSettings {
  id: number;
  storeName: string;
  logoUrl?: string;
  darkLogoUrl?: string;
  bannerUrl?: string;
  darkBannerUrl?: string;
  contactEmail?: string;
  contactPhone?: string;
  address?: string;
  description?: string;
}

// Cart Types
export interface AddCartItemRequest {
  username: string;
  productVariantId: number;
  quantity: number;
}

export interface CartItemResponse {
  id: number;
  productVariant: ProductVariantResponse;
  quantity: number;
  price: number;
}

export interface CartResponse {
  id: number;
  userId: string;
  items: CartItemResponse[];
  totalPrice: number;
  createdAt: string;
  updatedAt: string;
}

// Pagination Types
export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
}

export interface Pageable {
  page?: number;
  size?: number;
  sort?: string;
}

export interface Slide {
  image: string;
  alt: string;
  link?: string;
}
