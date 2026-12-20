package com.notshahrad.ecommerce.controller;

import com.notshahrad.ecommerce.dto.showcaseitem.ShowcaseResponse;
import com.notshahrad.ecommerce.dto.showcaseitem.ShowcaseSearchCriteria;
import com.notshahrad.ecommerce.service.ShowcaseService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class ShowcaseController {
    private final ShowcaseService showcases;

    public ShowcaseController(ShowcaseService showcases) {
        this.showcases = showcases;
    }

    // Keep the installed deployment health check working during the upgrade.
    @GetMapping({"/showcase/all", "/showcase-item/all"})
    public List<ShowcaseResponse> all() {
        return showcases.findAll();
    }

    @GetMapping("/showcase/search")
    public Page<ShowcaseResponse> search(@ModelAttribute ShowcaseSearchCriteria criteria,
                                         @PageableDefault(sort = {"priority", "id"}) Pageable pageable) {
        return showcases.search(criteria, pageable);
    }

    @GetMapping("/showcase/{id}")
    public ShowcaseResponse find(@PathVariable Long id) {
        return showcases.findById(id);
    }

    @GetMapping("/showcase/mini/{mini}")
    public List<ShowcaseResponse> mini(@PathVariable Boolean mini) {
        return showcases.findByMini(mini);
    }
}
