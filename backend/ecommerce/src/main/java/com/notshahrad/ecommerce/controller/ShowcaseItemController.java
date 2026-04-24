package com.notshahrad.ecommerce.controller;

import com.notshahrad.ecommerce.dto.showcaseitem.ShowcaseItemMapper;
import com.notshahrad.ecommerce.dto.showcaseitem.ShowcaseItemResponse;
import com.notshahrad.ecommerce.dto.showcaseitem.ShowcaseItemSearchCriteria;
import com.notshahrad.ecommerce.service.ShowcaseItemService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/showcase-item")
public class ShowcaseItemController {

    private final ShowcaseItemService showcaseItemService;
    private final ShowcaseItemMapper showcaseItemMapper;

    @Autowired
    public ShowcaseItemController(ShowcaseItemService showcaseItemService,
                                  ShowcaseItemMapper showcaseItemMapper) {
        this.showcaseItemService = showcaseItemService;
        this.showcaseItemMapper = showcaseItemMapper;
    }

    @GetMapping("/all")
    public ResponseEntity<List<ShowcaseItemResponse>> loadAll() {
        List<ShowcaseItemResponse> responses = showcaseItemService.findAll().stream()
                .map(showcaseItemMapper::showcaseItemToShowcaseItemResponse).toList();
        return ResponseEntity.ok().body(responses);
    }

    @GetMapping("/search")
    public ResponseEntity<Page<ShowcaseItemResponse>> search(
            @ModelAttribute ShowcaseItemSearchCriteria searchCriteria,
            Pageable pageable) {
        Page<ShowcaseItemResponse> responsePage = showcaseItemService.criteriaSearch(searchCriteria, pageable)
                .map(showcaseItemMapper::showcaseItemToShowcaseItemResponse);
        return ResponseEntity.ok().body(responsePage);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ShowcaseItemResponse> loadById(@PathVariable Long id) {
        var showcaseItem = showcaseItemService.findById(id).orElseThrow();
        ShowcaseItemResponse response = showcaseItemMapper.showcaseItemToShowcaseItemResponse(showcaseItem);
        return ResponseEntity.ok().body(response);
    }

    @GetMapping("/mini/{mini}")
    public ResponseEntity<List<ShowcaseItemResponse>> findByMini(@PathVariable Boolean mini) {
        List<ShowcaseItemResponse> responses = showcaseItemService.findByMini(mini).stream()
                .map(showcaseItemMapper::showcaseItemToShowcaseItemResponse).toList();
        return ResponseEntity.ok().body(responses);
    }
}
