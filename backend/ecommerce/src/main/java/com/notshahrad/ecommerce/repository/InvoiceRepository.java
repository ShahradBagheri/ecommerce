package com.notshahrad.ecommerce.repository;

import com.notshahrad.ecommerce.entity.Invoice;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface InvoiceRepository extends JpaRepository<Invoice, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Invoice> findLockedById(Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select invoice from Invoice invoice where invoice.order.id = :orderId
            and (invoice.adjustmentsRecorded is null or invoice.adjustmentsRecorded = false)
            """)
    List<Invoice> findLegacyInvoicesForUpdate(Long orderId);
}
