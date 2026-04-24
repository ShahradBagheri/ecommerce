package com.notshahrad.ecommerce.service;

import com.notshahrad.ecommerce.base.BaseService;
import com.notshahrad.ecommerce.dto.showcaseitem.ShowcaseItemSearchCriteria;
import com.notshahrad.ecommerce.entity.ShowcaseItem;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface ShowcaseItemService extends BaseService<ShowcaseItem, Long> {

    ShowcaseItem save(ShowcaseItem showcaseItem);

    ShowcaseItem update(ShowcaseItem showcaseItem);

    Page<ShowcaseItem> criteriaSearch(ShowcaseItemSearchCriteria criteria, Pageable pageable);

    java.util.List<ShowcaseItem> findByMini(Boolean mini);

}
