package com.congthanh.productservice.application.service;

import com.congthanh.commonservice.exception.ConflictException;
import com.congthanh.commonservice.exception.NotFoundException;
import com.congthanh.commonservice.id.Snowflake;
import com.congthanh.productservice.application.dto.AttributeGroupDto;
import com.congthanh.productservice.application.dto.request.AttributeGroupRequest;
import com.congthanh.productservice.application.port.in.AttributeGroupService;
import com.congthanh.productservice.application.port.out.AttributeGroupRepository;
import com.congthanh.productservice.domain.model.AttributeGroup;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AttributeGroupServiceImpl implements AttributeGroupService {

    private final AttributeGroupRepository attributeGroupRepository;

    @Override
    @Transactional(readOnly = true)
    public List<AttributeGroupDto> list() {
        return attributeGroupRepository.findAll().stream().map(AttributeGroupDto::of).toList();
    }

    @Override
    @Transactional
    public AttributeGroupDto create(AttributeGroupRequest request) {
        AttributeGroup attributeGroup = AttributeGroup.define(Snowflake.nextId(), request.name(), request.displayOrder());
        requireUnique(attributeGroup);
        attributeGroupRepository.save(attributeGroup);
        return AttributeGroupDto.of(attributeGroup);
    }

    @Override
    @Transactional
    public AttributeGroupDto update(Long id, AttributeGroupRequest request) {
        AttributeGroup attributeGroup = require(id);
        attributeGroup.rename(request.name(), request.displayOrder());
        requireUnique(attributeGroup);
        attributeGroupRepository.save(attributeGroup);
        return AttributeGroupDto.of(attributeGroup);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        require(id);
        attributeGroupRepository.delete(id);
    }

    private AttributeGroup require(Long id) {
        return attributeGroupRepository.findById(id).orElseThrow(() -> new NotFoundException("attribute group not found: " + id));
    }

    private void requireUnique(AttributeGroup g) {
        attributeGroupRepository.findByNameIgnoreCase(g.name()).filter(o -> !o.id().equals(g.id())).ifPresent(o -> {
            throw new ConflictException("attribute group name already exists: " + g.name());
        });
    }
}
