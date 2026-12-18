package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.entity.StoreSettings;
import com.notshahrad.ecommerce.repository.StoreSettingsRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class StoreSettingsServiceImplTest {

    @Mock
    private StoreSettingsRepository storeSettingsRepository;

    private StoreSettingsServiceImpl storeSettingsService;

    @BeforeEach
    void setUp() {
        storeSettingsService = new StoreSettingsServiceImpl(storeSettingsRepository);
    }

    @Test
    void loadSettingReturnsExistingSettings() {
        StoreSettings settings = new StoreSettings();
        settings.setStoreName("Shop");
        when(storeSettingsRepository.findBySingletonKey("STORE_SETTINGS")).thenReturn(Optional.of(settings));

        StoreSettings result = storeSettingsService.loadSetting();

        assertEquals(settings, result);
    }

    @Test
    void updateSettingPersistsChanges() {
        StoreSettings incoming = new StoreSettings();
        incoming.setStoreName("Updated");
        incoming.setStoreEmail("shop@example.com");
        incoming.setAboutDescription("A neighborhood shop.\nWelcome!");

        when(storeSettingsRepository.findBySingletonKey("STORE_SETTINGS")).thenReturn(Optional.empty());
        when(storeSettingsRepository.saveAndFlush(org.mockito.ArgumentMatchers.any(StoreSettings.class))).thenAnswer(invocation -> invocation.getArgument(0));

        StoreSettings result = storeSettingsService.updateSetting(incoming);

        assertEquals("Updated", result.getStoreName());
        assertEquals("shop@example.com", result.getStoreEmail());
        assertEquals("A neighborhood shop.\nWelcome!", result.getAboutDescription());
        verify(storeSettingsRepository).saveAndFlush(org.mockito.ArgumentMatchers.any(StoreSettings.class));
    }

    @Test
    void descriptionCanBeClearedAndIsPreservedWhenOmitted() {
        StoreSettings existing = new StoreSettings();
        existing.setAboutDescription("Previous description");
        when(storeSettingsRepository.findBySingletonKey("STORE_SETTINGS")).thenReturn(Optional.of(existing));
        when(storeSettingsRepository.saveAndFlush(org.mockito.ArgumentMatchers.any(StoreSettings.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        StoreSettings incoming = new StoreSettings();
        incoming.setStoreName("Shop");
        assertEquals("Previous description", storeSettingsService.updateSetting(incoming).getAboutDescription());
        incoming.setAboutDescription("");
        assertEquals("", storeSettingsService.updateSetting(incoming).getAboutDescription());
    }

    @Test
    void heroImageCanBeSetPreservedAndReset() {
        StoreSettings existing = new StoreSettings();
        when(storeSettingsRepository.findBySingletonKey("STORE_SETTINGS")).thenReturn(Optional.of(existing));
        when(storeSettingsRepository.saveAndFlush(existing)).thenReturn(existing);

        StoreSettings incoming = new StoreSettings();
        incoming.setStoreName("Shop");
        incoming.setHeroImageUrl("/uploads/hero.jpg");
        assertEquals("/uploads/hero.jpg", storeSettingsService.updateSetting(incoming).getHeroImageUrl());

        incoming.setHeroImageUrl(null);
        assertEquals("/uploads/hero.jpg", storeSettingsService.updateSetting(incoming).getHeroImageUrl());

        incoming.setHeroImageUrl("");
        assertNull(storeSettingsService.updateSetting(incoming).getHeroImageUrl());
    }
}
