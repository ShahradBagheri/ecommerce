package com.notshahrad.ecommerce.controller;

import com.notshahrad.ecommerce.dto.delivery.DeliveryScheduleDto;
import com.notshahrad.ecommerce.dto.delivery.DeliveryScheduleDto.*;
import com.notshahrad.ecommerce.service.impl.DeliveryScheduleService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
public class DeliveryScheduleController {
    private final DeliveryScheduleService service;

    public DeliveryScheduleController(DeliveryScheduleService service) {
        this.service = service;
    }

    @GetMapping("/admin/delivery-schedule/load")
    @PreAuthorize("hasRole('ADMIN')")
    public Settings load() { return service.settings(); }

    @PutMapping("/admin/delivery-schedule/update")
    @PreAuthorize("hasRole('ADMIN')")
    public Settings update(@RequestBody DeliveryScheduleDto request) { return service.update(request); }

    @GetMapping("/delivery/availability")
    public Availability availability() { return service.availability(); }
}
