package com.notshahrad.ecommerce.service;

import com.notshahrad.ecommerce.base.BaseService;
import com.notshahrad.ecommerce.entity.Unit;

public interface UnitService extends BaseService<Unit,Long> {
    Unit save(Unit unit);

    Unit update(Unit unit);
}
