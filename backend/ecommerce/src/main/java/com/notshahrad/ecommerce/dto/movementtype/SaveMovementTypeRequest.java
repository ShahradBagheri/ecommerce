package com.notshahrad.ecommerce.dto.movementtype;

import com.notshahrad.ecommerce.enums.MovementDirection;

public record SaveMovementTypeRequest(String name,
                                      MovementDirection movementDirection) {
}
