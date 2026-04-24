package com.notshahrad.ecommerce.dto.category;

import com.notshahrad.ecommerce.dto.subcategory.SubcategoryResponse;

import java.util.List;

public record CategoryResponse(Long id,
                               String name,
                               List<SubcategoryResponse> subcategories,
                               Long priority) {
}
