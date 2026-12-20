package com.notshahrad.ecommerce.dto.showcaseitem;

import com.notshahrad.ecommerce.entity.ShowcaseItem;

public record ShowcaseItemResponse(Long id, Type type, Long targetId, String name) {
    public enum Type { BRAND, PRODUCT, CATEGORY, SUBCATEGORY }

    public static ShowcaseItemResponse from(ShowcaseItem item) {
        if (item.getBrand() != null) {
            var brand = item.getBrand();
            return new ShowcaseItemResponse(item.getId(), Type.BRAND, brand.getId(), brand.getName());
        }
        if (item.getProduct() != null) {
            var product = item.getProduct();
            return new ShowcaseItemResponse(item.getId(), Type.PRODUCT, product.getId(), product.getName());
        }
        if (item.getCategory() != null) {
            var category = item.getCategory();
            return new ShowcaseItemResponse(item.getId(), Type.CATEGORY, category.getId(), category.getName());
        }
        var subcategory = item.getSubcategory();
        return new ShowcaseItemResponse(item.getId(), Type.SUBCATEGORY, subcategory.getId(), subcategory.getName());
    }
}
