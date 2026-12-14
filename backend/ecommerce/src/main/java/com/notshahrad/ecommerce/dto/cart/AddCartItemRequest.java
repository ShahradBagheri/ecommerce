package com.notshahrad.ecommerce.dto.cart;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties("price")
public record AddCartItemRequest(Long productVariantId,
                                 Long quantity) {
}
