package com.notshahrad.ecommerce.repository;

import com.notshahrad.ecommerce.entity.MovementType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface MovementTypeRepository extends JpaRepository<MovementType, Long> {
}
