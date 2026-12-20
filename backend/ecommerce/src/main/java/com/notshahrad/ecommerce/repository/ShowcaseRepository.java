package com.notshahrad.ecommerce.repository;

import com.notshahrad.ecommerce.entity.Showcase;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;

import java.util.List;
import java.util.Optional;

public interface ShowcaseRepository extends JpaRepository<Showcase, Long>, JpaSpecificationExecutor<Showcase> {
    List<Showcase> findByMiniOrderByPriorityAscIdAsc(Boolean mini);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Showcase> findLockedById(Long id);
}
