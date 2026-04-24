package com.notshahrad.ecommerce.service;

import com.notshahrad.ecommerce.base.BaseService;
import com.notshahrad.ecommerce.entity.MovementType;

public interface MovementTypeService extends BaseService<MovementType, Long> {
    MovementType save(MovementType movementType);

    MovementType update(MovementType movementType);
}
