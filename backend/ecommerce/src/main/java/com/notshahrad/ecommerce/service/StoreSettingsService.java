package com.notshahrad.ecommerce.service;

import com.notshahrad.ecommerce.entity.StoreSettings;

public interface StoreSettingsService {

    StoreSettings loadSetting();

    StoreSettings updateSetting(StoreSettings settings);
}
