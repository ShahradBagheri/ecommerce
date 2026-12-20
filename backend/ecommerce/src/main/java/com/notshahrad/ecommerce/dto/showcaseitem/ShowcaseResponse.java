package com.notshahrad.ecommerce.dto.showcaseitem;

import com.notshahrad.ecommerce.entity.Showcase;

import java.util.List;

public record ShowcaseResponse(Long id, String imageUrl, Boolean mini, String caption, Long priority,
                               List<ShowcaseItemResponse> items) {
    public static ShowcaseResponse from(Showcase showcase) {
        return new ShowcaseResponse(showcase.getId(), showcase.getImageUrl(), showcase.getMini(), showcase.getCaption(),
                showcase.getPriority(), showcase.getItems().stream().map(ShowcaseItemResponse::from).toList());
    }
}
