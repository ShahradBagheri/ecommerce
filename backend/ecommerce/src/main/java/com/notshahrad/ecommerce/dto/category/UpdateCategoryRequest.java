package com.notshahrad.ecommerce.dto.category;

public record UpdateCategoryRequest(Long id,
                                    String name,
                                    Long priority) {
}
