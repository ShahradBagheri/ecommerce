package com.notshahrad.ecommerce.service;

import com.notshahrad.ecommerce.base.BaseEntity;
import com.notshahrad.ecommerce.dto.showcaseitem.ShowcaseInput;
import com.notshahrad.ecommerce.dto.showcaseitem.ShowcaseItemResponse;
import com.notshahrad.ecommerce.dto.showcaseitem.ShowcaseItemResponse.Type;
import com.notshahrad.ecommerce.dto.showcaseitem.ShowcaseResponse;
import com.notshahrad.ecommerce.dto.showcaseitem.ShowcaseSearchCriteria;
import com.notshahrad.ecommerce.entity.Showcase;
import com.notshahrad.ecommerce.entity.ShowcaseItem;
import com.notshahrad.ecommerce.repository.*;
import com.notshahrad.ecommerce.util.FileStorageService;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Order;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.BiConsumer;

@Service
@Transactional(readOnly = true)
public class ShowcaseService {
    private static final Sort DISPLAY_ORDER = Sort.by("priority", "id");

    private final ShowcaseRepository showcases;
    private final BrandRepository brands;
    private final ProductRepository products;
    private final CategoryRepository categories;
    private final SubcategoryRepository subcategories;
    private final FileStorageService files;

    public ShowcaseService(ShowcaseRepository showcases, BrandRepository brands, ProductRepository products,
                           CategoryRepository categories, SubcategoryRepository subcategories, FileStorageService files) {
        this.showcases = showcases;
        this.brands = brands;
        this.products = products;
        this.categories = categories;
        this.subcategories = subcategories;
        this.files = files;
    }

    public List<ShowcaseResponse> findAll() {
        return showcases.findAll(DISPLAY_ORDER).stream().map(ShowcaseResponse::from).toList();
    }

    public List<ShowcaseResponse> findByMini(Boolean mini) {
        return showcases.findByMiniOrderByPriorityAscIdAsc(mini).stream().map(ShowcaseResponse::from).toList();
    }

    public ShowcaseResponse findById(Long id) {
        return showcases.findById(id).map(ShowcaseResponse::from).orElseThrow(() -> notFound(id));
    }

    public Page<ShowcaseResponse> search(ShowcaseSearchCriteria criteria, Pageable pageable) {
        Sort sort = pageable.getSort().isSorted() ? pageable.getSort() : DISPLAY_ORDER;
        Specification<Showcase> specification = Specification.allOf(
                matchingTarget("brand", criteria.brandName()),
                matchingTarget("product", criteria.productName()),
                matchingTarget("category", criteria.categoryName()),
                matchingTarget("subcategory", criteria.subcategoryName()),
                (root, query, builder) -> criteria.mini() == null ? null : builder.equal(root.get("mini"), criteria.mini()),
                orderedBy(sort));
        return showcases.findAll(specification, PageRequest.of(pageable.getPageNumber(), pageable.getPageSize()))
                .map(ShowcaseResponse::from);
    }

    private Specification<Showcase> orderedBy(Sort sort) {
        return (root, query, builder) -> {
            if (query.getResultType() == Long.class) return null;

            var orders = new ArrayList<Order>();
            for (Sort.Order column : sort) {
                var property = column.getProperty();
                if (List.of("brand.name", "product.name", "category.name", "subcategory.name").contains(property)) {
                    // Use the alphabetically first linked name without multiplying showcase rows.
                    var firstName = query.subquery(String.class);
                    var item = firstName.from(ShowcaseItem.class);
                    var name = item.join(property.substring(0, property.indexOf('.'))).<String>get("name");
                    firstName.select(builder.least(name)).where(builder.equal(item.get("showcase"), root));
                    orders.add(column.isAscending() ? builder.asc(firstName) : builder.desc(firstName));
                } else if (List.of("id", "mini", "priority", "caption", "createdAt").contains(property)) {
                    orders.add(column.isAscending() ? builder.asc(root.get(property)) : builder.desc(root.get(property)));
                } else {
                    throw new IllegalArgumentException("Invalid showcase sort field: " + property);
                }
            }
            if (sort.getOrderFor("id") == null) orders.add(builder.asc(root.get("id")));
            query.orderBy(orders);
            return null;
        };
    }

    private Specification<Showcase> matchingTarget(String field, String name) {
        return (root, query, builder) -> {
            if (name == null || name.isBlank()) return null;

            var match = query.subquery(Integer.class);
            var item = match.from(ShowcaseItem.class);
            Predicate matchesName = builder.like(builder.lower(item.join(field).get("name")),
                    "%" + name.strip().toLowerCase(Locale.ROOT) + "%");
            match.select(builder.literal(1)).where(builder.equal(item.get("showcase"), root), matchesName);
            return builder.exists(match);
        };
    }

    @Transactional(rollbackFor = IOException.class)
    public ShowcaseResponse save(Long id, ShowcaseInput input, MultipartFile image) throws IOException {
        Showcase showcase = id == null ? new Showcase() : showcases.findLockedById(id).orElseThrow(() -> notFound(id));
        if (id == null || input.hasSelection()) replaceItems(showcase, input);
        if (input.caption() != null) {
            String caption = input.caption().strip();
            if (caption.length() > 255) throw new IllegalArgumentException("Caption exceeds 255 characters");
            showcase.setCaption(caption.isEmpty() ? null : caption);
        }
        if (input.mini() != null) showcase.setMini(input.mini());
        if (input.priority() != null) showcase.setPriority(input.priority());

        if (image != null && !image.isEmpty()) {
            String previous = showcase.getImageUrl();
            String uploaded = files.saveFile(image);
            showcase.setImageUrl(uploaded);
            cleanupImageAfterTransaction(previous, uploaded);
        }

        return ShowcaseResponse.from(showcases.saveAndFlush(showcase));
    }

    @Transactional
    public void delete(Long id) {
        Showcase showcase = showcases.findLockedById(id).orElseThrow(() -> notFound(id));
        showcases.delete(showcase);
        cleanupImageAfterTransaction(showcase.getImageUrl(), null);
    }

    private void cleanupImageAfterTransaction(String previous, String uploaded) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                files.deleteFile(status == STATUS_COMMITTED ? previous : uploaded);
            }
        });
    }

    private void replaceItems(Showcase showcase, ShowcaseInput input) {
        Map<Target, ShowcaseItem> selected = new LinkedHashMap<>();
        select(selected, showcase, Type.BRAND, input.brandIds(), brands, ShowcaseItem::setBrand);
        select(selected, showcase, Type.PRODUCT, input.productIds(), products, ShowcaseItem::setProduct);
        select(selected, showcase, Type.CATEGORY, input.categoryIds(), categories, ShowcaseItem::setCategory);
        select(selected, showcase, Type.SUBCATEGORY, input.subcategoryIds(), subcategories, ShowcaseItem::setSubcategory);
        if (selected.isEmpty()) throw new IllegalArgumentException("Select at least one showcase destination");

        // Retain links that are still selected so their IDs and unique keys stay stable.
        showcase.getItems().removeIf(item -> {
            ShowcaseItemResponse response = ShowcaseItemResponse.from(item);
            return selected.remove(new Target(response.type(), response.targetId())) == null;
        });
        showcase.getItems().addAll(selected.values());
    }

    private <T extends BaseEntity> void select(Map<Target, ShowcaseItem> selected, Showcase showcase, Type type,
                                               List<Long> ids, JpaRepository<T, Long> repository,
                                               BiConsumer<ShowcaseItem, T> attach) {
        if (ids == null || ids.isEmpty()) return;
        var unique = new LinkedHashSet<>(ids);
        if (unique.stream().anyMatch(id -> id == null || id < 1)) {
            throw new IllegalArgumentException("Showcase destination IDs must be positive");
        }
        var found = new LinkedHashMap<Long, T>();
        for (T entity : repository.findAllById(unique)) found.put(entity.getId(), entity);

        for (Long id : unique) {
            T entity = found.get(id);
            if (entity == null) throw new IllegalArgumentException(type + " #" + id + " was not found");
            var link = new ShowcaseItem();
            link.setShowcase(showcase);
            attach.accept(link, entity);
            selected.put(new Target(type, id), link);
        }
    }

    private ResponseStatusException notFound(Long id) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Showcase #" + id + " was not found");
    }

    private record Target(Type type, Long id) {}
}
