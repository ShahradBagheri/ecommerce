package com.notshahrad.ecommerce.controller;

import com.notshahrad.ecommerce.entity.StoreSettings;
import com.notshahrad.ecommerce.service.StoreSettingsService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/store-settings")
public class StoreSettingsController {

    private final StoreSettingsService  storeSettingsService;

    public StoreSettingsController(StoreSettingsService storeSettingsService) {
        this.storeSettingsService = storeSettingsService;
    }

    @GetMapping("/load")
    public ResponseEntity<StoreSettings> loadSettings() {
        StoreSettings storeSettings = storeSettingsService.loadSetting();
        return ResponseEntity.ok(storeSettings);
    }

}
