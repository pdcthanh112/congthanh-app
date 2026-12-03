package com.congthanh.productservice.adapter.out.persistence.attribute;

import com.congthanh.commonservice.exception.ConflictException;
import com.congthanh.productservice.application.port.out.AttributeGroupRepository;
import com.congthanh.productservice.domain.model.AttributeGroup;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Component
class AttributeGroupPersistenceAdapter implements AttributeGroupRepository {

    private final AttributeGroupJpaRepository attributeGroupJpaRepository;

    AttributeGroupPersistenceAdapter(AttributeGroupJpaRepository attributeGroupJpaRepository) {
        this.attributeGroupJpaRepository = attributeGroupJpaRepository;
    }

    @Override
    public Optional<AttributeGroup> findById(Long id) {
        return attributeGroupJpaRepository.findById(id).map(AttributeGroupPersistenceAdapter::toDomain);
    }

    @Override
    public Optional<AttributeGroup> findByNameIgnoreCase(String name) {
        return attributeGroupJpaRepository.findByNameIgnoreCase(name).map(AttributeGroupPersistenceAdapter::toDomain);
    }

    @Override
    public List<AttributeGroup> findAll() {
        return attributeGroupJpaRepository.findAllByOrderByDisplayOrderAscNameAsc().stream().map(AttributeGroupPersistenceAdapter::toDomain).toList();
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public void save(AttributeGroup g) {
        AttributeGroupEntity e = attributeGroupJpaRepository.findById(g.id()).orElseGet(() -> AttributeGroupEntity.builder().id(g.id()).build());
        e.setName(g.name());
        e.setDisplayOrder(g.displayOrder());
        try {
            attributeGroupJpaRepository.saveAndFlush(e);
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("attribute group name already exists", ex);
        }
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public void delete(Long id) {
        attributeGroupJpaRepository.deleteById(id);
        attributeGroupJpaRepository.flush();
    }

    private static AttributeGroup toDomain(AttributeGroupEntity e) {
        return AttributeGroup.rehydrate(e.getId(), e.getName(), e.getDisplayOrder());
    }
}
