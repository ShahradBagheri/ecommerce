package com.notshahrad.ecommerce.dto.showcaseitem;

import java.util.List;

public record ShowcaseInput(List<Long> brandIds, List<Long> productIds, List<Long> categoryIds,
                            List<Long> subcategoryIds, Boolean mini, String caption, Long priority) {
    public boolean hasSelection() {
        return brandIds != null || productIds != null || categoryIds != null || subcategoryIds != null;
    }
}
