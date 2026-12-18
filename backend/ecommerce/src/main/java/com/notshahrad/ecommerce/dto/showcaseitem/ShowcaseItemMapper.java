package com.notshahrad.ecommerce.dto.showcaseitem;

import com.notshahrad.ecommerce.entity.Brand;
import com.notshahrad.ecommerce.entity.Category;
import com.notshahrad.ecommerce.entity.Product;
import com.notshahrad.ecommerce.entity.Subcategory;
import com.notshahrad.ecommerce.entity.ShowcaseItem;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface ShowcaseItemMapper {

    @Mapping(target = "brand", source = "brandId")
    @Mapping(target = "product", source = "productId")
    @Mapping(target = "category", source = "categoryId")
    @Mapping(target = "subcategory", source = "subcategoryId")
    ShowcaseItem saveShowcaseItemRequestToShowcaseItem(SaveShowcaseItemRequest request);

    @Mapping(target = "brand", source = "brandId")
    @Mapping(target = "product", source = "productId")
    @Mapping(target = "category", source = "categoryId")
    @Mapping(target = "subcategory", source = "subcategoryId")
    ShowcaseItem updateShowcaseItemRequestToShowcaseItem(UpdateShowcaseItemRequest request);

    @Mapping(target = "brandId", source = "brand.id")
    @Mapping(target = "brandName", source = "brand.name")
    @Mapping(target = "productId", source = "product.id")
    @Mapping(target = "categoryId", source = "category.id")
    @Mapping(target = "subcategoryId", source = "subcategory.id")
    @Mapping(target = "productName", source = "product.name")
    @Mapping(target = "categoryName", source = "category.name")
    @Mapping(target = "subcategoryName", source = "subcategory.name")
    ShowcaseItemResponse showcaseItemToShowcaseItemResponse(ShowcaseItem showcaseItem);

    default Brand mapBrand(Long id) {
        if (id == null) return null;
        Brand brand = new Brand();
        brand.setId(id);
        return brand;
    }

    default Product map(Long id) {
        if (id == null) {
            return null;
        }
        Product product = new Product();
        product.setId(id);
        return product;
    }

    default Category mapCategory(Long id) {
        if (id == null) {
            return null;
        }
        Category category = new Category();
        category.setId(id);
        return category;
    }

    default Subcategory mapSubcategory(Long id) {
        if (id == null) {
            return null;
        }
        Subcategory subcategory = new Subcategory();
        subcategory.setId(id);
        return subcategory;
    }
}
