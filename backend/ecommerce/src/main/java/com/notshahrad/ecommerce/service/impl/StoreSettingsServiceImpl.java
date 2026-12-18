package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.base.BaseServiceImpl;
import com.notshahrad.ecommerce.entity.StoreSettings;
import com.notshahrad.ecommerce.repository.StoreSettingsRepository;
import com.notshahrad.ecommerce.service.StoreSettingsService;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@Transactional
public class StoreSettingsServiceImpl extends BaseServiceImpl<StoreSettings, Long> implements StoreSettingsService {

    private static final String CACHE_NAME = "storeSettings";

    private final StoreSettingsRepository storeSettingsRepository;

    protected StoreSettingsServiceImpl(StoreSettingsRepository storeSettingsRepository) {
        super(storeSettingsRepository);
        this.storeSettingsRepository = storeSettingsRepository;
    }

    @Override
    @Cacheable(value = CACHE_NAME, key = "'singleton'")
    public StoreSettings loadSetting() {

        Optional<StoreSettings> optional =
                storeSettingsRepository.findBySingletonKey("STORE_SETTINGS");

        if (optional.isPresent()) {
            return optional.get();
        }

        try {
            StoreSettings settings = new StoreSettings();
            settings.setStoreName("default");

            return storeSettingsRepository.saveAndFlush(settings);

        } catch (DataIntegrityViolationException e) {
            return storeSettingsRepository
                    .findBySingletonKey("STORE_SETTINGS")
                    .orElseThrow();
        }
    }

    @Override
    @CacheEvict(value = CACHE_NAME, key = "'singleton'")
    public StoreSettings updateSetting(StoreSettings settings) {

        StoreSettings existing = storeSettingsRepository
                .findBySingletonKey("STORE_SETTINGS")
                .orElseGet(() -> {
                    StoreSettings s = new StoreSettings();
                    s.setStoreName("default");
                    return s;
                });

        applySettings(existing, settings);
        try {
            return storeSettingsRepository.saveAndFlush(existing);
        } catch (DataIntegrityViolationException e) {
            StoreSettings retry = storeSettingsRepository
                    .findBySingletonKey("STORE_SETTINGS")
                    .orElseThrow();
            applySettings(retry, settings);
            return storeSettingsRepository.saveAndFlush(retry);
        }
    }

    private void applySettings(StoreSettings existing, StoreSettings settings) {
        existing.setStoreName(settings.getStoreName());
        if (settings.getAllowNegativeStock() != null) existing.setAllowNegativeStock(settings.getAllowNegativeStock());

        if (settings.getLogoUrl() != null) {
            existing.setLogoUrl(settings.getLogoUrl());
        }

        if (settings.getBannerUrl() != null) {
            existing.setBannerUrl(settings.getBannerUrl());
        }

        if (settings.getDarkLogoUrl() != null) {
            existing.setDarkLogoUrl(settings.getDarkLogoUrl());
        }

        if (settings.getDarkBannerUrl() != null) {
            existing.setDarkBannerUrl(settings.getDarkBannerUrl());
        }

        if (settings.getHeroImageUrl() != null) {
            existing.setHeroImageUrl(settings.getHeroImageUrl().isBlank() ? null : settings.getHeroImageUrl());
        }

        if (settings.getStoreTelephone() != null) {
            existing.setStoreTelephone(settings.getStoreTelephone());
        }

        if (settings.getStoreEmail() != null) {
            existing.setStoreEmail(settings.getStoreEmail());
        }

        if (settings.getStoreMobile() != null) {
            existing.setStoreMobile(settings.getStoreMobile());
        }

        if (settings.getStoreAddress() != null) {
            existing.setStoreAddress(settings.getStoreAddress());
        }
        if (settings.getAboutDescription() != null) {
            existing.setAboutDescription(settings.getAboutDescription());
        }

        if (settings.getStoreTelegramUrl() != null) {
            existing.setStoreTelegramUrl(settings.getStoreTelegramUrl());
        }

        if (settings.getStoreInstagramUrl() != null) {
            existing.setStoreInstagramUrl(settings.getStoreInstagramUrl());
        }

        if (settings.getStoreLanguage() != null) {
            existing.setStoreLanguage(settings.getStoreLanguage());
        }

    }
}

