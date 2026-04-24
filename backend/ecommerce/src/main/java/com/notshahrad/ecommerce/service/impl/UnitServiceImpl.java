package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.base.BaseServiceImpl;
import com.notshahrad.ecommerce.dto.unit.UnitMapper;
import com.notshahrad.ecommerce.entity.Unit;
import com.notshahrad.ecommerce.repository.UnitRepository;
import com.notshahrad.ecommerce.service.UnitService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class UnitServiceImpl extends BaseServiceImpl<Unit, Long> implements UnitService {

    private final UnitRepository unitRepository;
    private final UnitMapper unitMapper;

    @Autowired
    protected UnitServiceImpl(UnitRepository unitRepository,
                             UnitMapper unitMapper) {
        super(unitRepository);
        this.unitRepository = unitRepository;
        this.unitMapper = unitMapper;
    }

    @Override
    public Unit save(Unit unit) {
        return unitRepository.save(unit);
    }

    @Override
    public Unit update(Unit unit) {
        if (unit.getId() == null) {
            throw new IllegalArgumentException("Unit id is required for update");
        }
        unitRepository.findById(unit.getId()).orElseThrow(() -> new IllegalArgumentException("Unit not found"));
        return unitRepository.save(unit);
    }
}
