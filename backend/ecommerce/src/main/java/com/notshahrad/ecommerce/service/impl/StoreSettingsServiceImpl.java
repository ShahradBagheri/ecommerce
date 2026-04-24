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

        existing.setStoreName(settings.getStoreName());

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

        try {
            return storeSettingsRepository.saveAndFlush(existing);
        } catch (DataIntegrityViolationException e) {
            StoreSettings retry = storeSettingsRepository
                    .findBySingletonKey("STORE_SETTINGS")
                    .orElseThrow();

            retry.setStoreName(settings.getStoreName());

            if (settings.getLogoUrl() != null) {
                retry.setLogoUrl(settings.getLogoUrl());
            }

            if (settings.getBannerUrl() != null) {
                retry.setBannerUrl(settings.getBannerUrl());
            }

            if (settings.getDarkLogoUrl() != null) {
                retry.setDarkLogoUrl(settings.getDarkLogoUrl());
            }

            if (settings.getDarkBannerUrl() != null) {
                retry.setDarkBannerUrl(settings.getDarkBannerUrl());
            }

            return storeSettingsRepository.saveAndFlush(retry);
        }
    }
}

