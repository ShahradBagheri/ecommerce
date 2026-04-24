package com.notshahrad.ecommerce.entity;

import com.notshahrad.ecommerce.base.BaseEntity;
import com.notshahrad.ecommerce.enums.Language;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import lombok.Data;

@Entity
@Data
public class StoreSettings extends BaseEntity {

    @Column(name = "singleton_key", nullable = false, unique = true)
    private String singletonKey = "STORE_SETTINGS";
    private String storeName;
    private String logoUrl;
    private String bannerUrl;
    private String darkLogoUrl;
    private String darkBannerUrl;
    private String storeTelephone;
    private String storeEmail;
    private String storeMobile;
    private String storeAddress;
    private String storeTelegramUrl;
    private String storeInstagramUrl;

    @Enumerated(EnumType.STRING)
    private Language storeLanguage;

}
