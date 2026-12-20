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
}

export interface SignupVerificationRequest {
  verificationId: string;
  code: string;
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

export interface UserProfileResponse {
  id: number;
  username: string;
  email?: string | null;
  phoneNumber?: string | null;
  address?: string | null;
}

export interface UpdateUserProfileRequest {
  username: string;
  email?: string | null;
  phoneNumber: string;
  address?: string | null;
}

export interface SaleTotals {
  subtotal: number;
  shippingAmount: number;
  taxPercentage: number;
  taxAmount: number;
  totalPrice: number;
  adjustments?: PriceAdjustment[];
}

export interface CheckoutQuote { cart: CartResponse; totals: SaleTotals; }

import { OrderDelivery } from '@shared/delivery';
import { PriceAdjustment } from '@shared/price-adjustment';

export interface OrderResponse extends OrderDelivery {
  id: number;
  orderNumber: string;
  simulatedPaymentTotal?: number | null;
  paymentStatus?: 'AWAITING_PAYMENT' | 'FAILED' | 'PAID' | 'EXPIRED' | 'CANCELLED' | null;
  paymentExpiresAt?: string | null;
  userId: number;
  orderDate: string;
  status: 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  subtotal?: number;
  shippingAmount?: number;
  taxPercentage?: number;
  taxAmount?: number;
  totalPrice: number | string | null;
  adjustments?: PriceAdjustment[];
  items?: unknown[];
}

// Product Types
export interface BrandResponse { id: number; name: string; imageUrl: string; priority: number; }

export interface ProductResponse {
  brandId?: number | null;
  descriptionHtml?: string;
  id: number;
  name: string;
  description?: string;
  imageUrl?: string;
  baseUnitId: number;
  subCategoryId: number;
  productStockType: ProductStockType;
  priority: number;
}

export interface ProductSearchCriteria {
  productName?: string;
  categoryId?: number;
  subcategoryId?: number;
  unitId?: number;
  productStockType?: ProductStockType;
}

export enum ProductStockType {
  SHARED = 'SHARED',
  VARIANT = 'VARIANT'
}

export interface ProductVariantResponse {
  id: number;
  name: string;
  value: string;
  price: number;
  stock: number;
}

export interface ProductVariantDetailsResponse {
  id: number;
  name: string;
  stock: number;
  price: number | null;
  salePrice: number | null;
  baseUnitAmount: number;
}

export interface ProductCardResponse {
  productId: number;
  productName: string;
  productDescription?: string;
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
  brandIds?: number[];
  name?: string;
  subcategoryId?: number;
  categoryId?: number;
  productSortType?: ProductSortType;
}

export interface ProductDetailsResponse {
  brand?: BrandResponse | null;
  descriptionHtml?: string;
  id: number;
  name: string;
  description: string;
  imageUrl: string;
  subCategoryId: number;
  stockType: ProductStockType;
  stock: number;
  productVariantDetails: ProductVariantDetailsResponse[];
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
  brandId: number | null;
  brandName: string | null;
  productId: number | null;
  productName: string | null;
  categoryId: number | null;
  categoryName: string | null;
  subcategoryId: number | null;
  subcategoryName: string | null;
  imageUrl: string | null;
  mini: boolean | null;
  caption?: string | null;
  subcategoryIds?: number[] | null;
  priority: number;
}

export interface ShowcaseItemSearchCriteria {
  brandName?: string;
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
  heroImageUrl?: string | null;
  darkBannerUrl?: string;
  contactEmail?: string;
  contactPhone?: string;
  address?: string;
  description?: string;
  aboutDescription?: string | null;
  storeTelephone?: string | null;
  storeMobile?: string | null;
  storeEmail?: string | null;
  storeAddress?: string | null;
  storeTelegramUrl?: string | null;
  storeInstagramUrl?: string | null;
}

// Cart Types
export interface AddCartItemRequest {
  productVariantId: number;
  quantity: number;
}

export interface CartItemResponse {
  id: number;
  productVariantId: number;
  productName: string;
  variantAmount: number;
  unitName: string;
  quantity: number;
  pricePerUnit: number | null;
}

export interface CartResponse {
  userId: number;
  username: string;
  items: CartItemResponse[];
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
