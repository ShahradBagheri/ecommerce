package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.entity.Brand;
import com.notshahrad.ecommerce.repository.BrandRepository;
import com.notshahrad.ecommerce.repository.ProductRepository;
import com.notshahrad.ecommerce.util.FileStorageService;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class BrandServiceTest {
    final BrandRepository brands = mock(BrandRepository.class);
    final ProductRepository products = mock(ProductRepository.class);
    final FileStorageService files = mock(FileStorageService.class);
    final BrandService service = new BrandService(brands, products, files);

    @Test
    void createsNormalizedBrandAndRejectsDuplicate() throws Exception {
        var image = new MockMultipartFile("image", "logo.png", "image/png", new byte[]{1});
        when(files.saveFile(image)).thenReturn("/uploads/logo.png");
        when(brands.saveAndFlush(any())).thenAnswer(call -> call.getArgument(0));
        Brand saved = service.save(null, "  Acme ", 2L, image);
        assertThat(saved.getName()).isEqualTo("Acme");
        assertThat(saved.getNormalizedName()).isEqualTo("acme");
        assertThat(saved.getImageUrl()).isEqualTo("/uploads/logo.png");
        saved.setId(1L);
        when(brands.findByNormalizedName("acme")).thenReturn(Optional.of(saved));
        assertThatThrownBy(() -> service.save(null, "ACME", 1L, image)).hasMessageContaining("already exists");
        verify(files, times(1)).saveFile(image);
    }

    @Test
    void assignedBrandCannotBeDeleted() {
        Brand brand = new Brand(); brand.setId(1L); brand.setImageUrl("/uploads/logo.png");
        when(brands.findById(1L)).thenReturn(Optional.of(brand));
        when(products.existsByBrandId(1L)).thenReturn(true);
        assertThatThrownBy(() -> service.delete(1L)).hasMessageContaining("products");
        verify(brands, never()).delete(any());
        verifyNoInteractions(files);
    }
}
