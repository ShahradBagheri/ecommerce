package com.notshahrad.ecommerce.entity;

import com.notshahrad.ecommerce.base.BaseEntity;
import com.notshahrad.ecommerce.enums.InvoiceStatus;
import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Data
public class Invoice extends BaseEntity {

    @ManyToOne
    private Order order;

    private LocalDateTime invoiceDate;

    private LocalDateTime dueDate;

    @OneToMany(mappedBy = "invoice", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<InvoiceItem> items = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "invoice_adjustments", joinColumns = @JoinColumn(name = "invoice_id"))
    @OrderColumn(name = "position")
    private List<PriceAdjustment> adjustments = new ArrayList<>();

    private Boolean adjustmentsRecorded;

    public void recordAdjustments(List<PriceAdjustment> lines) {
        adjustments.clear();
        adjustments.addAll(lines);
        adjustmentsRecorded = true;
    }

    @Enumerated(EnumType.STRING)
    private InvoiceStatus status;
}
