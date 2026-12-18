package com.notshahrad.ecommerce.controller.admin;

import com.notshahrad.ecommerce.entity.StoreSettings;
import com.notshahrad.ecommerce.service.StoreSettingsService;
import com.notshahrad.ecommerce.util.FileStorageService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

@RestController
@RequestMapping("/admin/store-settings")
public class AdminStoreSettingsController {

    private final StoreSettingsService storeSettingsService;
    private final FileStorageService fileStorageService;


    public AdminStoreSettingsController(StoreSettingsService storeSettingsService, FileStorageService fileStorageService) {
        this.storeSettingsService = storeSettingsService;
        this.fileStorageService = fileStorageService;
    }

    @PostMapping("/update")
    public ResponseEntity<StoreSettings> updateSettings(@RequestParam String storeName,
                                                        @RequestParam(required = false) MultipartFile logo,
                                                        @RequestParam(required = false) MultipartFile banner,
                                                        @RequestParam(required = false) MultipartFile darkLogo,
                                                        @RequestParam(required = false) MultipartFile darkBanner,
                                                        @RequestParam(required = false) MultipartFile heroImage,
                                                        @RequestParam(defaultValue = "false") boolean resetHeroImage,
                                                        @RequestParam(required = false) String storeTelephone,
                                                        @RequestParam(required = false) String storeEmail,
                                                        @RequestParam(required = false) String storeMobile,
                                                        @RequestParam(required = false) String storeAddress,
                                                        @RequestParam(required = false) String aboutDescription,
                                                        @RequestParam(required = false) String storeTelegramUrl,
                                                        @RequestParam(required = false) String storeInstagramUrl,
                                                        @RequestParam(required = false) Boolean allowNegativeStock,
                                                        @RequestParam(required = false) String storeLanguage) throws IOException {
        String heroImageUrl = null;
        if (resetHeroImage) {
            heroImageUrl = "";
        } else if (heroImage != null && !heroImage.isEmpty()) {
            heroImageUrl = fileStorageService.saveFile(heroImage);
        }

        String logoUrl = null;
        if (logo != null && !logo.isEmpty()) {
            logoUrl = fileStorageService.saveFile(logo);
        }

        String bannerUrl = null;
        if (banner != null && !banner.isEmpty()) {
            bannerUrl = fileStorageService.saveFile(banner);
        }

        String darkLogoUrl = null;
        if (darkLogo != null && !darkLogo.isEmpty()) {
            darkLogoUrl = fileStorageService.saveFile(darkLogo);
        }

        String darkBannerUrl = null;
        if (darkBanner != null && !darkBanner.isEmpty()) {
            darkBannerUrl = fileStorageService.saveFile(darkBanner);
        }

        StoreSettings storeSettings = new StoreSettings();
        storeSettings.setStoreName(storeName);
        storeSettings.setAllowNegativeStock(allowNegativeStock);
        storeSettings.setLogoUrl(logoUrl);
        storeSettings.setBannerUrl(bannerUrl);
        storeSettings.setDarkLogoUrl(darkLogoUrl);
        storeSettings.setDarkBannerUrl(darkBannerUrl);
        storeSettings.setHeroImageUrl(heroImageUrl);
        storeSettings.setStoreTelephone(storeTelephone);
        storeSettings.setStoreEmail(storeEmail);
        storeSettings.setStoreMobile(storeMobile);
        storeSettings.setStoreAddress(storeAddress);
        storeSettings.setAboutDescription(aboutDescription);
        storeSettings.setStoreTelegramUrl(storeTelegramUrl);
        storeSettings.setStoreInstagramUrl(storeInstagramUrl);
        if (storeLanguage != null && !storeLanguage.isEmpty()) {
            storeSettings.setStoreLanguage(com.notshahrad.ecommerce.enums.Language.valueOf(storeLanguage.toUpperCase()));
        }
        return ResponseEntity.ok(storeSettingsService.updateSetting(storeSettings));
    }
}
