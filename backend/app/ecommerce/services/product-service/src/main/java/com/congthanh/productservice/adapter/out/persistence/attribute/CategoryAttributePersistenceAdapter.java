package com.congthanh.productservice.adapter.out.persistence.attribute;

import com.congthanh.productservice.application.port.out.CategoryAttributeRepository;
import com.congthanh.productservice.domain.model.CategoryAttributeTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Component
class CategoryAttributePersistenceAdapter implements CategoryAttributeRepository {

    private final CategoryAttributeJpaRepository categoryAttributeJpaRepository;

    CategoryAttributePersistenceAdapter(CategoryAttributeJpaRepository categoryAttributeJpaRepository) {
        this.categoryAttributeJpaRepository = categoryAttributeJpaRepository;
    }

    @Override
    public CategoryAttributeTemplate find(String categoryId) {
        return new CategoryAttributeTemplate(categoryId, categoryAttributeJpaRepository.findByCategoryIdOrderByDisplayOrderAscAttributeIdAsc(categoryId).stream()
                .map(e -> new CategoryAttributeTemplate.Item(e.getAttributeId(), e.isRequired(), e.getDisplayOrder()))
                .toList());
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public void replace(CategoryAttributeTemplate template) {
        categoryAttributeJpaRepository.deleteByCategory(template.categoryId());
        categoryAttributeJpaRepository.saveAll(template.items().stream()
                .map(i -> CategoryAttributeEntity.builder()
                        .categoryId(template.categoryId())
                        .attributeId(i.attributeId())
                        .required(i.required())
                        .displayOrder(i.displayOrder())
                        .build())
                .toList());
        categoryAttributeJpaRepository.flush();
    }
}
