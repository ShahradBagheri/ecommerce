package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.controller.ShowcaseController;
import com.notshahrad.ecommerce.controller.admin.AdminShowcaseController;
import com.notshahrad.ecommerce.dto.showcaseitem.ShowcaseInput;
import com.notshahrad.ecommerce.dto.showcaseitem.ShowcaseItemResponse;
import com.notshahrad.ecommerce.dto.showcaseitem.ShowcaseItemResponse.Type;
import com.notshahrad.ecommerce.entity.Brand;
import com.notshahrad.ecommerce.entity.Category;
import com.notshahrad.ecommerce.entity.Product;
import com.notshahrad.ecommerce.entity.Subcategory;
import com.notshahrad.ecommerce.enums.ProductStockType;
import com.notshahrad.ecommerce.service.ShowcaseService;
import com.notshahrad.ecommerce.util.FileStorageService;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.web.PageableHandlerMethodArgumentResolver;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.List;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.http.HttpMethod.PUT;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@DataJpaTest(showSql = false, properties = {
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
@Import(ShowcaseService.class)
class ShowcaseServiceTest {
    @Autowired EntityManager entities;
    @Autowired ShowcaseService showcases;
    @MockitoBean FileStorageService files;
    MockMvc mvc;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.standaloneSetup(new AdminShowcaseController(showcases), new ShowcaseController(showcases))
                .setCustomArgumentResolvers(new PageableHandlerMethodArgumentResolver()).build();
    }

    @Test
    void multipartCreateSearchAndEditPersistMultipleLinks() throws Exception {
        Brand first = brand("Acme");
        Brand second = brand("Zest");
        Category category = new Category();
        category.setName("Drinks");
        entities.persist(category);
        Product product = new Product();
        product.setName("Tea");
        product.setProductStockType(ProductStockType.SHARED);
        entities.persist(product);
        Subcategory subcategory = new Subcategory();
        subcategory.setName("Green tea");
        subcategory.setCategory(category);
        entities.persist(subcategory);
        var image = new MockMultipartFile("image", "banner.png", "image/png", new byte[]{1});
        when(files.saveFile(any())).thenReturn("/uploads/banner.png");

        mvc.perform(multipart("/admin/showcase/save").file(image)
                        .param("brandIds", first.getId() + "," + second.getId() + "," + first.getId())
                        .param("productIds", product.getId().toString()).param("categoryIds", category.getId().toString())
                        .param("subcategoryIds", subcategory.getId().toString())
                        .param("caption", "  Featured tea  ").param("mini", "true").param("priority", "2"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.items.length()").value(5))
                .andExpect(jsonPath("$.caption").value("Featured tea"))
                .andExpect(jsonPath("$.imageUrl").value("/uploads/banner.png"));
        entities.clear();

        var created = showcases.findAll().get(0);
        Long retainedId = created.items().stream().filter(item -> item.type() == Type.BRAND)
                .filter(item -> item.targetId().equals(second.getId())).findFirst().orElseThrow().id();

        mvc.perform(get("/showcase/search").param("brandName", "zEs").param("subcategoryName", "green")
                        .param("sort", "brand.name,desc"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(1));
        mvc.perform(get("/showcase/mini/true")).andExpect(jsonPath("$.length()").value(1));

        mvc.perform(multipart(PUT, "/admin/showcase/update").param("id", created.id().toString())
                        .param("brandIds", second.getId().toString()).param("caption", ""))
                .andExpect(status().isOk()).andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].id").value(retainedId.intValue()))
                .andExpect(jsonPath("$.caption").doesNotExist());
        entities.clear();

        showcases.save(created.id(), new ShowcaseInput(null, null, null, null, false, "Tea", null), null);
        assertThat(showcases.findById(created.id()).items()).extracting(ShowcaseItemResponse::id).containsExactly(retainedId);

        mvc.perform(delete("/admin/showcase/{id}", created.id())).andExpect(status().isNoContent());
        entities.flush();
        assertThat(showcases.findAll()).isEmpty();
        assertThat(entities.find(Brand.class, second.getId())).isNotNull();
    }

    @Test
    void refusesEmptyDestinations() {
        assertThatIllegalArgumentException().isThrownBy(() ->
                showcases.save(null, new ShowcaseInput(null, null, null, null, null, null, null), null))
                .withMessageContaining("Select at least one");
    }

    @Test
    void identifiesMissingTargets() {
        assertThatIllegalArgumentException().isThrownBy(() ->
                showcases.save(null, new ShowcaseInput(List.of(999L), null, null, null, null, null, null), null))
                .withMessageContaining("BRAND #999");
    }

    private Brand brand(String name) {
        Brand brand = new Brand();
        brand.setName(name);
        brand.setNormalizedName(name.toLowerCase(java.util.Locale.ROOT));
        brand.setImageUrl("/uploads/brand.png");
        brand.setPriority(0L);
        entities.persist(brand);
        return brand;
    }
}
