package com.notshahrad.ecommerce.dto.movementtype;

import com.notshahrad.ecommerce.entity.MovementType;
import com.notshahrad.ecommerce.enums.MovementDirection;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-04-10T15:02:41+0330",
    comments = "version: 1.5.5.Final, compiler: javac, environment: Java 24.0.2 (Eclipse Adoptium)"
)
@Component
public class MovementTypeMapperImpl implements MovementTypeMapper {

    @Override
    public MovementTypeResponse movementTypeToMovementTypeResponse(MovementType movementType) {
        if ( movementType == null ) {
            return null;
        }

        Long id = null;
        String name = null;
        MovementDirection movementDirection = null;

        id = movementType.getId();
        name = movementType.getName();
        movementDirection = movementType.getMovementDirection();

        MovementTypeResponse movementTypeResponse = new MovementTypeResponse( id, name, movementDirection );

        return movementTypeResponse;
    }

    @Override
    public MovementType saveMovementTypeRequestToMovementType(SaveMovementTypeRequest request) {
        if ( request == null ) {
            return null;
        }

        MovementType movementType = new MovementType();

        movementType.setName( request.name() );
        movementType.setMovementDirection( request.movementDirection() );

        return movementType;
    }

    @Override
    public MovementType updateMovementTypeRequestToMovementType(UpdateMovementTypeRequest request) {
        if ( request == null ) {
            return null;
        }

        MovementType movementType = new MovementType();

        movementType.setId( request.id() );
        movementType.setName( request.name() );
        movementType.setMovementDirection( request.movementDirection() );

        return movementType;
    }
}
