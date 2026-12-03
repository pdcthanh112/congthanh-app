package com.congthanh.productservice.adapter.out.persistence.product;

import com.congthanh.commonservice.exception.ConflictException;
import com.congthanh.productservice.domain.model.Specifications;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;

@Component
class ProductSpecificationsStore {

    private static final JsonMapper JSON = JsonMapper.builder().build();
    private static final TypeReference<List<Specifications.Group>> GROUPS = new TypeReference<>() {
    };

    private final JdbcClient jdbc;

    ProductSpecificationsStore(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    Specifications load(Long productId) {
        return jdbc.sql("SELECT specifications::text FROM products WHERE id = :id")
                .param("id", productId)
                .query(String.class)
                .optional()
                .map(ProductSpecificationsStore::parse)
                .orElse(Specifications.EMPTY);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    void save(Long productId, Specifications specifications, long expectedVersion) {
        int updated = jdbc.sql("""
                        UPDATE products SET specifications = CAST(:json AS jsonb), version = version + 1
                        WHERE id = :id AND version = :version""")
                .param("json", JSON.writeValueAsString(specifications.groups()))
                .param("id", productId)
                .param("version", expectedVersion)
                .update();
        if (updated == 0) {
            throw new ConflictException("product was changed by someone else");
        }
    }

    static Specifications parse(String json) {
        if (json == null || json.isBlank()) {
            return Specifications.EMPTY;
        }
        return new Specifications(JSON.readValue(json, GROUPS));
    }
}
