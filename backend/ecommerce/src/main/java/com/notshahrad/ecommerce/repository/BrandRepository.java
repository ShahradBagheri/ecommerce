package com.notshahrad.ecommerce.repository;

import com.notshahrad.ecommerce.entity.Brand;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface BrandRepository extends JpaRepository<Brand, Long> {
    List<Brand> findAllByOrderByPriorityAscIdAsc();
    Optional<Brand> findByNormalizedName(String normalizedName);
}
