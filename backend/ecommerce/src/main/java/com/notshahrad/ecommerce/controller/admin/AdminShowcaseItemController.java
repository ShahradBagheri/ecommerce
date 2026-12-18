package com.notshahrad.ecommerce.controller.admin;

import com.notshahrad.ecommerce.dto.showcaseitem.SaveShowcaseItemRequest;
import com.notshahrad.ecommerce.dto.showcaseitem.ShowcaseItemMapper;
import com.notshahrad.ecommerce.dto.showcaseitem.ShowcaseItemResponse;
import com.notshahrad.ecommerce.dto.showcaseitem.UpdateShowcaseItemRequest;
import com.notshahrad.ecommerce.service.ShowcaseItemService;
import com.notshahrad.ecommerce.util.FileStorageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@PreAuthorize("hasRole('ADMIN')")
@RequestMapping("/admin/showcase-item")
public class AdminShowcaseItemController {

    private final ShowcaseItemService showcaseItemService;
    private final ShowcaseItemMapper showcaseItemMapper;
    private final FileStorageService fileStorageService;

    @Autowired
    public AdminShowcaseItemController(ShowcaseItemService showcaseItemService,
                                      ShowcaseItemMapper showcaseItemMapper,
                                      FileStorageService fileStorageService) {
        this.showcaseItemService = showcaseItemService;
        this.showcaseItemMapper = showcaseItemMapper;
        this.fileStorageService = fileStorageService;
    }

    @PostMapping("/save")
    public ResponseEntity<ShowcaseItemResponse> saveShowcaseItem(
            @RequestParam(required = false) Long brandId,
            @RequestParam(required = false) Long productId,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Long subcategoryId,
            @RequestParam(required = false) Boolean mini,
            @RequestParam(required = false) Boolean foodOnly,
            @RequestParam(required = false) Long priority,
            @RequestParam(required = false) MultipartFile image) throws Exception {

        String imageUrl = null;
        if (image != null && !image.isEmpty()) {
            imageUrl = fileStorageService.saveFile(image);
        }

        SaveShowcaseItemRequest request = new SaveShowcaseItemRequest(brandId, productId, categoryId, subcategoryId, imageUrl, mini, foodOnly, priority);
        var showcaseItem = showcaseItemMapper.saveShowcaseItemRequestToShowcaseItem(request);
        var result = showcaseItemService.save(showcaseItem);
        return ResponseEntity.ok(showcaseItemMapper.showcaseItemToShowcaseItemResponse(result));
    }

    @PutMapping("/update")
    public ResponseEntity<ShowcaseItemResponse> updateShowcaseItem(
            @RequestParam Long id,
            @RequestParam(required = false) Long brandId,
            @RequestParam(required = false) Long productId,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Long subcategoryId,
            @RequestParam(required = false) Boolean mini,
            @RequestParam(required = false) Boolean foodOnly,
            @RequestParam(required = false) Long priority,
            @RequestParam(required = false) MultipartFile image) throws Exception {

        String imageUrl = null;
        if (image != null && !image.isEmpty()) {
            imageUrl = fileStorageService.saveFile(image);
        }

        UpdateShowcaseItemRequest request = new UpdateShowcaseItemRequest(id, brandId, productId, categoryId, subcategoryId, imageUrl, mini, foodOnly, priority);
        var showcaseItem = showcaseItemMapper.updateShowcaseItemRequestToShowcaseItem(request);
        var result = showcaseItemService.update(showcaseItem);
        return ResponseEntity.ok(showcaseItemMapper.showcaseItemToShowcaseItemResponse(result));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteShowcaseItem(@PathVariable Long id) {
        showcaseItemService.deleteById(id);
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }
}
