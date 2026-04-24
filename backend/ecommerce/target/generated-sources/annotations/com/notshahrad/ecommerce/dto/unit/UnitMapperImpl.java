package com.notshahrad.ecommerce.dto.unit;

import com.notshahrad.ecommerce.entity.Unit;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-04-10T15:02:41+0330",
    comments = "version: 1.5.5.Final, compiler: javac, environment: Java 24.0.2 (Eclipse Adoptium)"
)
@Component
public class UnitMapperImpl implements UnitMapper {

    @Override
    public UnitResponse unitToUnitResponse(Unit unit) {
        if ( unit == null ) {
            return null;
        }

        Long id = null;
        String name = null;
        String shortName = null;

        id = unit.getId();
        name = unit.getName();
        shortName = unit.getShortName();

        UnitResponse unitResponse = new UnitResponse( id, name, shortName );

        return unitResponse;
    }

    @Override
    public Unit saveUnitRequestToUnit(SaveUnitRequest request) {
        if ( request == null ) {
            return null;
        }

        Unit unit = new Unit();

        unit.setName( request.name() );
        unit.setShortName( request.shortName() );

        return unit;
    }

    @Override
    public Unit updateUnitRequestToUnit(UpdateUnitRequest request) {
        if ( request == null ) {
            return null;
        }

        Unit unit = new Unit();

        unit.setId( request.id() );
        unit.setName( request.name() );
        unit.setShortName( request.shortName() );

        return unit;
    }
}
