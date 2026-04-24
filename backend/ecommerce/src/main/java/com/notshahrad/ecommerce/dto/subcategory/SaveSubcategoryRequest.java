package com.notshahrad.ecommerce.dto.subcategory;

public record SaveSubcategoryRequest(String name,
                                     Long categoryId,
                                     Long priority) {
}
