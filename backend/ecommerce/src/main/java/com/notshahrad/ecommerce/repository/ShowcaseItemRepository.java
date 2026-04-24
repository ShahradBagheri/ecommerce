package com.notshahrad.ecommerce.repository;

import com.notshahrad.ecommerce.entity.ShowcaseItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

@Repository
public interface ShowcaseItemRepository extends JpaRepository<ShowcaseItem, Long>, JpaSpecificationExecutor<ShowcaseItem> {
    
    java.util.List<ShowcaseItem> findByMini(Boolean mini);
}
