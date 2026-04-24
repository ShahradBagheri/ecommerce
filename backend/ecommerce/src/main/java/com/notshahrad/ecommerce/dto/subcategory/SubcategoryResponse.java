package com.notshahrad.ecommerce.dto.subcategory;

public record SubcategoryResponse(Long id,
                                  String name,
                                  Long categoryId,
                                  Long priority) {
}
