package com.notshahrad.ecommerce.dto.product;

import com.notshahrad.ecommerce.dto.productvariant.ProductVariantDetailsResponse;
import com.notshahrad.ecommerce.enums.ProductStockType;

import java.math.BigDecimal;
import java.util.List;

public record ProductDetailsResponse(Long id,
                                     String name,
                                     String description,
                                     String imageUrl,
                                     Long subCategoryId,
                                     ProductStockType stockType,
                                     BigDecimal stock,
                                     List<ProductVariantDetailsResponse> productVariantDetails,
                                     com.notshahrad.ecommerce.dto.brand.BrandResponse brand,
                                     String descriptionHtml) {
}
