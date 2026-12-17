package com.notshahrad.ecommerce.controller;

import com.notshahrad.ecommerce.dto.sale.SaleSettingsDto;
import com.notshahrad.ecommerce.service.impl.SaleSettingsService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
public class SaleSettingsController {
    private final SaleSettingsService service;

    public SaleSettingsController(SaleSettingsService service) {
        this.service = service;
    }

    @GetMapping("/admin/sale-settings/load")
    @PreAuthorize("hasRole('ADMIN')")
    public SaleSettingsDto load() {
        return service.load();
    }

    @PutMapping("/admin/sale-settings/update")
    @PreAuthorize("hasRole('ADMIN')")
    public SaleSettingsDto update(@RequestBody SaleSettingsDto request) {
        return service.update(request);
    }
}
