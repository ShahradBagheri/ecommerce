package com.notshahrad.ecommerce.controller.admin;

import com.notshahrad.ecommerce.dto.showcaseitem.ShowcaseInput;
import com.notshahrad.ecommerce.dto.showcaseitem.ShowcaseResponse;
import com.notshahrad.ecommerce.service.ShowcaseService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

@RestController
@PreAuthorize("hasRole('ADMIN')")
@RequestMapping("/admin/showcase")
public class AdminShowcaseController {
    private final ShowcaseService showcases;

    public AdminShowcaseController(ShowcaseService showcases) {
        this.showcases = showcases;
    }

    @PostMapping("/save")
    public ShowcaseResponse save(@ModelAttribute ShowcaseInput input,
                                 @RequestParam(required = false) MultipartFile image) throws IOException {
        return showcases.save(null, input, image);
    }

    @PutMapping("/update")
    public ShowcaseResponse update(@RequestParam Long id, @ModelAttribute ShowcaseInput input,
                                   @RequestParam(required = false) MultipartFile image) throws IOException {
        return showcases.save(id, input, image);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        showcases.delete(id);
    }
}
