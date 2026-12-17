package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.entity.Brand;
import com.notshahrad.ecommerce.repository.BrandRepository;
import com.notshahrad.ecommerce.repository.ProductRepository;
import com.notshahrad.ecommerce.util.FileStorageService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Locale;

@Service
public class BrandService {
    private final BrandRepository brands;
    private final ProductRepository products;
    private final FileStorageService files;

    public BrandService(BrandRepository brands, ProductRepository products, FileStorageService files) {
        this.brands = brands;
        this.products = products;
        this.files = files;
    }

    public List<Brand> findAll() {
        return brands.findAllByOrderByPriorityAscIdAsc();
    }

    @Transactional(rollbackFor = IOException.class)
    public Brand save(Long id, String name, Long priority, MultipartFile image) throws IOException {
        if (name == null || name.isBlank() || name.trim().length() > 255 || priority == null || priority < 0) {
            throw new IllegalArgumentException("Brand name and non-negative priority are required");
        }
        Brand brand = id == null ? new Brand() : brands.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Brand not found"));
        String normalized = name.trim().toLowerCase(Locale.ROOT);
        if (brands.findByNormalizedName(normalized).filter(existing -> !existing.getId().equals(id)).isPresent()) {
            throw new IllegalArgumentException("Brand name already exists");
        }
        String previousImage = brand.getImageUrl();
        if (image != null && !image.isEmpty()) brand.setImageUrl(files.saveFile(image));
        if (brand.getImageUrl() == null) throw new IllegalArgumentException("Brand image is required");
        brand.setName(name.trim());
        brand.setNormalizedName(normalized);
        brand.setPriority(priority);
        try {
            Brand saved = brands.saveAndFlush(brand);
            if (previousImage != null && !previousImage.equals(saved.getImageUrl())) files.deleteFile(previousImage);
            return saved;
        } catch (RuntimeException exception) {
            if (!brand.getImageUrl().equals(previousImage)) files.deleteFile(brand.getImageUrl());
            throw exception;
        }
    }

    @Transactional
    public void delete(Long id) {
        Brand brand = brands.findById(id).orElseThrow(() -> new IllegalArgumentException("Brand not found"));
        if (products.existsByBrandId(id)) throw new IllegalArgumentException("Remove the brand from its products before deleting it");
        brands.delete(brand);
        brands.flush();
        files.deleteFile(brand.getImageUrl());
    }
}
