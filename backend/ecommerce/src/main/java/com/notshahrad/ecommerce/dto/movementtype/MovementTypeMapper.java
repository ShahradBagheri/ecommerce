package com.notshahrad.ecommerce.dto.movementtype;

import com.notshahrad.ecommerce.entity.MovementType;
import org.mapstruct.Mapper;
import org.mapstruct.factory.Mappers;

@Mapper(componentModel = "spring")
public interface MovementTypeMapper {

    MovementTypeMapper INSTANCE = Mappers.getMapper(MovementTypeMapper.class);

    MovementTypeResponse movementTypeToMovementTypeResponse(MovementType movementType);

    MovementType saveMovementTypeRequestToMovementType(SaveMovementTypeRequest request);

    MovementType updateMovementTypeRequestToMovementType(UpdateMovementTypeRequest request);
}
