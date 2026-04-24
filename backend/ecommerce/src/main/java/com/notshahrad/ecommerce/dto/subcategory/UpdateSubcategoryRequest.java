package com.notshahrad.ecommerce.dto.subcategory;

public record UpdateSubcategoryRequest(Long id,
                                       String name,
                                       Long categoryId,
                                       Long priority) {
}
