package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.base.BaseServiceImpl;
import com.notshahrad.ecommerce.entity.MovementType;
import com.notshahrad.ecommerce.repository.MovementTypeRepository;
import com.notshahrad.ecommerce.service.MovementTypeService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class MovementTypeServiceImpl extends BaseServiceImpl<MovementType, Long> implements MovementTypeService {

    private final MovementTypeRepository movementTypeRepository;

    @Autowired
    public MovementTypeServiceImpl(MovementTypeRepository movementTypeRepository) {
        super(movementTypeRepository);
        this.movementTypeRepository = movementTypeRepository;
    }

    @Override
    public MovementType save(MovementType movementType) {
        return movementTypeRepository.save(movementType);
    }

    @Override
    public MovementType update(MovementType movementType) {
        return movementTypeRepository.save(movementType);
    }
}
