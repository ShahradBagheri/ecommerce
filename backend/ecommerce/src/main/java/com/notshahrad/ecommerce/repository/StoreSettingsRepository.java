package com.notshahrad.ecommerce.repository;

import com.notshahrad.ecommerce.entity.StoreSettings;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface StoreSettingsRepository extends JpaRepository<StoreSettings, Long> {

    Optional<StoreSettings> findBySingletonKey(String key);
    boolean existsBySingletonKeyAndAllowNegativeStockTrue(String key);
}
