package com.notshahrad.ecommerce.dto.brand;

import com.notshahrad.ecommerce.entity.Brand;

public record BrandResponse(Long id, String name, String imageUrl, Long priority) {
    public static BrandResponse from(Brand brand) {
        return new BrandResponse(brand.getId(), brand.getName(), brand.getImageUrl(), brand.getPriority());
    }
}
