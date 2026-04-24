package com.notshahrad.ecommerce.dto.unit;

import com.notshahrad.ecommerce.entity.Unit;
import org.mapstruct.Mapper;
import org.mapstruct.factory.Mappers;

@Mapper(componentModel = "spring")
public interface UnitMapper {

    UnitMapper INSTANCE = Mappers.getMapper(UnitMapper.class);

    UnitResponse unitToUnitResponse(Unit unit);

    Unit saveUnitRequestToUnit(SaveUnitRequest request);

    Unit updateUnitRequestToUnit(UpdateUnitRequest request);
}
