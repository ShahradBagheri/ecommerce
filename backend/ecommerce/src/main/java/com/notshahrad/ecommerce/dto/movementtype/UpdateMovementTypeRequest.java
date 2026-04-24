package com.notshahrad.ecommerce.dto.movementtype;

import com.notshahrad.ecommerce.enums.MovementDirection;

public record UpdateMovementTypeRequest(Long id,
                                        String name,
                                        MovementDirection movementDirection) {
}
