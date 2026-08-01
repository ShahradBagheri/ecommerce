import React from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import apiService from "../services/apiService";

export interface ProductCardProps {
  productId: number;
  productName: string;
  productDescription?: string;
  productImageUrl: string;
  basePrice: number;
  salePrice: number | null;
  discountPercentage: number;
  hasStock: boolean;
  size?: "tiny" | "small" | "medium" | "large";
  onClick?: (productId: number) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  productId,
  productName,
  productDescription,
  productImageUrl,
  basePrice,
  salePrice,
  discountPercentage,
  hasStock,
  size = "small",
  onClick
}) => {
  const navigate = useNavigate();
  const safeBasePrice = Number.isFinite(basePrice) ? basePrice : 0;
  const safeSalePrice = salePrice !== null && Number.isFinite(salePrice) ? salePrice : null;

  const handleClick = () => {
    if (!hasStock) {
      return;
    }

    if (onClick) {
      onClick(productId);
    }

    navigate(`/product/${productId}`);
  };

  const { t } = useTranslation();
  const effectiveSalePrice = safeSalePrice ?? safeBasePrice;
  const isOnSale = safeSalePrice !== null && safeSalePrice < safeBasePrice;

  const sizeClasses = {
    tiny: "p-1 gap-1 min-h-[110px] w-[110px] max-w-[120px]",
    small: "p-2 gap-2 min-h-[180px] w-[180px] max-w-[200px]",
    medium: "p-3 gap-3 min-h-[380px] w-[220px] max-w-[240px]",
    large: "p-4 gap-4 min-h-[440px] w-[260px] max-w-[280px]"
  };

  const aspectClasses = {
    tiny: "aspect-square",
    small: "aspect-[3/4]",
    medium: "aspect-[3/4]",
    large: "aspect-[3/4]"
  };

  return (
    <div
      onClick={handleClick}
      className={`
        w-full
        border border-gray-200 dark:border-gray-700
        rounded-lg
        flex flex-col
        cursor-pointer
        transition-all duration-200
        bg-white dark:bg-gray-800
        text-gray-900 dark:text-gray-100
        ${!hasStock
          ? "opacity-60 bg-gray-100 dark:bg-gray-800 cursor-default"
          : "hover:shadow-lg dark:hover:shadow-black/40"}
        ${sizeClasses[size]}
      `}
    >
      {/* Image */}
      <div className={`relative w-full ${aspectClasses[size]} bg-gray-100 dark:bg-gray-800 rounded-md overflow-hidden flex items-center justify-center`}>
        <img
          src={apiService.getImageUrl(productImageUrl)}
          alt={productName}
          className="w-full h-full object-cover"
          sizes={size === 'tiny' ? '100px' : size === 'small' ? '180px' : size === 'medium' ? '220px' : '260px'}
        />
        {!hasStock && (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="pointer-events-none transform -rotate-12 bg-black/50 text-white text-xs sm:text-sm font-bold tracking-wider px-3 py-1">
              {t("common.outOfStock")}
            </span>
          </div>
        )}
      </div>

      {/* Title */}
      <h3 className="m-0 font-semibold text-sm md:text-base line-clamp-2">
        {productName}
      </h3>

      {productDescription && size !== "tiny" && (
        <p className="m-0 line-clamp-2 text-xs text-gray-500 dark:text-gray-400">
          {productDescription}
        </p>
      )}

      {/* Price */}
      <div className="flex flex-wrap items-center gap-2 text-sm min-w-0">
        {isOnSale ? (
          <>
            <span className="font-bold whitespace-nowrap">
              ${effectiveSalePrice.toFixed(2)}
            </span>

            <span className="line-through text-gray-500 dark:text-gray-400 text-xs whitespace-nowrap">
              ${safeBasePrice.toFixed(2)}
            </span>

            <span className="ml-auto shrink-0 bg-red-600 dark:bg-red-500 text-white text-xs px-2 py-0.5 rounded whitespace-nowrap">
              -{discountPercentage}%
            </span>
          </>
        ) : (
          <span className="font-bold whitespace-nowrap">
            ${safeBasePrice.toFixed(2)}
          </span>
        )}
      </div>

    </div>
  );
};
