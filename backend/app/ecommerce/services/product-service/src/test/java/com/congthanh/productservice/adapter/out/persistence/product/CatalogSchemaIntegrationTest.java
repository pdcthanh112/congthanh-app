package com.congthanh.productservice.adapter.out.persistence.product;

import com.congthanh.commonservice.autoconfigure.CommonCoreAutoConfiguration;
import com.congthanh.commonservice.exception.BadRequestException;
import com.congthanh.commonservice.exception.ConflictException;
import com.congthanh.platform.outbox.OutboxWriter;
import com.congthanh.productservice.adapter.out.persistence.attribute.ProductAttributePersistenceAdapter;
import com.congthanh.productservice.adapter.out.persistence.variantoption.VariantOptionPersistenceAdapter;
import com.congthanh.productservice.application.dto.ProductCategoryDTO;
import com.congthanh.productservice.application.dto.ProductDTO;
import com.congthanh.productservice.application.dto.ProductImageDTO;
import com.congthanh.productservice.application.dto.request.ChangeSpecificationsRequest;
import com.congthanh.productservice.application.dto.request.CreateProductRequest;
import com.congthanh.productservice.application.dto.request.CreateVariantRequest;
import com.congthanh.productservice.application.dto.request.CreateVariantRequest.OptionSelection;
import com.congthanh.productservice.application.dto.request.ProductAttributeValueRequest;
import com.congthanh.productservice.application.dto.request.UpdateProductRequest;
import com.congthanh.productservice.application.port.in.ProductReadModelUseCase;
import com.congthanh.productservice.application.port.out.CategoryCatalog;
import com.congthanh.productservice.application.service.ProductAttributeValueServiceImpl;
import com.congthanh.productservice.application.service.ProductCategoryServiceImpl;
import com.congthanh.productservice.application.service.ProductImageServiceImpl;
import com.congthanh.productservice.application.service.ProductServiceImpl;
import com.congthanh.productservice.application.service.VariantOptionServiceImpl;
import com.congthanh.productservice.domain.model.Specifications;
import com.congthanh.productservice.domain.model.enums.ProductStatus;
import com.congthanh.productservice.grpc.ProductUpserted;
import com.google.protobuf.Any;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.ImportAutoConfiguration;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.aot.DisabledInAotMode;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;

import java.lang.reflect.Proxy;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import javax.sql.DataSource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Changelog thật (Liquibase + seed) trên Postgres 18: Hibernate validate schema, adapter persistence lưu aggregate và
 * ghi outbox, use case tạo/sửa/xoá sản phẩm và variant, ràng buộc DB (ADR 0030). Cần Docker:
 * {@code ./gradlew :services:product-service:integrationTest}.
 */
@Tag("integration")
@DisabledInAotMode // cần container lúc chạy, không dựng context sẵn lúc build AOT
@Testcontainers
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@ImportAutoConfiguration(CommonCoreAutoConfiguration.class) // @DataJpaTest không nạp auditing (created_by/updated_by)
@TestPropertySource(properties = {
        "spring.jpa.hibernate.ddl-auto=validate",
        "spring.liquibase.contexts=seed",
        "common.audit.system-auditor=catalog-test"
})
@Import({ProductPersistenceAdapter.class, ProductSnapshotReader.class, ProductQueryAdapter.class, ProductSpecificationsStore.class,
        ProductAttributePersistenceAdapter.class, VariantOptionPersistenceAdapter.class,
        ProductServiceImpl.class, VariantOptionServiceImpl.class, ProductCategoryServiceImpl.class, ProductImageServiceImpl.class,
        ProductAttributeValueServiceImpl.class, CatalogSchemaIntegrationTest.Fakes.class})
class CatalogSchemaIntegrationTest {

    static final Long IPHONE = 369334726608713L;
    static final long COLOR = 1865809232457271L;
    static final long CAPACITY = 1865809232457272L;
    static final long PAGES = 16556939800219645L;

    @Container
    static PostgreSQLContainer postgres = new PostgreSQLContainer(
            DockerImageName.parse("pgvector/pgvector:0.8.1-pg18-trixie").asCompatibleSubstituteFor("postgres"))
            .withInitScript("db/integration-init.sql");

    @DynamicPropertySource
    static void datasource(DynamicPropertyRegistry r) {
        r.add("spring.datasource.url", () -> postgres.getJdbcUrl() + "&currentSchema=product_service");
        r.add("spring.datasource.username", postgres::getUsername);
        r.add("spring.datasource.password", postgres::getPassword);
    }

    /** Cổng ra không thuộc DB: danh mục (catalog-service) và read model chỉ cần bản giả tối thiểu; outbox thật. */
    @TestConfiguration
    static class Fakes {
        @Bean
        OutboxWriter outboxWriter(DataSource dataSource) {
            return new OutboxWriter(JdbcClient.create(dataSource), "product-service", Clock.systemUTC());
        }

        @Bean
        CategoryCatalog categoryCatalog() {
            return new CategoryCatalog() {
                @Override
                public CategoryRef byId(String id) {
                    return new CategoryRef(id, id, id);
                }

                @Override
                public CategoryRef bySlug(String slug) {
                    return new CategoryRef(slug, slug, slug);
                }

                @Override
                public List<CategoryRef> byIds(List<String> ids) {
                    return ids.stream().map(this::byId).toList();
                }

                @Override
                public void validate(List<String> ids) {
                    if (ids.contains("missing")) {
                        throw new IllegalArgumentException("unknown category missing");
                    }
                }
            };
        }

        @Bean
        ProductReadModelUseCase readModel() {
            return (ProductReadModelUseCase) Proxy.newProxyInstance(getClass().getClassLoader(),
                    new Class<?>[]{ProductReadModelUseCase.class}, (proxy, m, args) -> {
                        throw new UnsupportedOperationException(m.getName());
                    });
        }
    }

    @Autowired ProductJpaRepository products;
    @Autowired VariantOptionCombinationJpaRepository combinations;
    @Autowired ProductQueryAdapter queries;
    @Autowired ProductServiceImpl productService;
    @Autowired VariantOptionServiceImpl variants;
    @Autowired ProductCategoryServiceImpl categoryService;
    @Autowired ProductImageServiceImpl imageService;
    @Autowired ProductAttributeValueServiceImpl attributeValues;
    @Autowired JdbcTemplate jdbc;
    @Autowired TestEntityManager entityManager;

    @AfterEach
    void clearAuthentication() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void seedIsNormalisedAndQueriesWork() {
        assertThat(products.findVariants(IPHONE)).hasSize(12).allSatisfy(v -> assertThat(v.getVariantKey()).isNotBlank());
        assertThat(combinations.findByParent(IPHONE)).hasSize(24);
        assertThat(combinations.findByVariant(772266622382519L))
                .extracting(c -> c.getVariantOption().getName() + "=" + c.getVariantOptionValue().getValue())
                .containsExactly("Color=Black", "Capacity=128 GB");
        assertThat(queries.lookup("iphone 16", 50)).extracting(ProductDTO::getSlug).contains("iphone-16-pro-max", "iphone-16-pro");
        assertThat(queries.activeInCategory("3247917155611621", 1, 10).getResponseList()).extracting(ProductDTO::getId)
                .containsExactly(String.valueOf(IPHONE));
        assertThat(queries.detail(279094089499572L)).get().satisfies(p -> assertThat(p.getAttribute()).hasSize(4));
        assertThat(queries.usedOptionValues(IPHONE)).hasSize(7);
    }

    @Test
    void createVariantReusesValuesComputesKeyAndRejectsDuplicates() {
        var created = variants.createVariant(IPHONE, new CreateVariantRequest(null, "IP16PM-BLUE-128", null,
                new BigDecimal("27000000"), "vnd", null,
                List.of(new OptionSelection(String.valueOf(COLOR), "Blue"), new OptionSelection(String.valueOf(CAPACITY), "128 gb"))));
        products.flush();

        ProductEntity v = products.findById(Long.valueOf(created.id())).orElseThrow();
        assertThat(v.getParent().getId()).isEqualTo(IPHONE);
        assertThat(v.getCurrency()).isEqualTo("VND");
        assertThat(v.getName()).isEqualTo("Iphone 16 Pro Max Blue 128 GB");
        // "128 gb" khớp giá trị đã có (không phân biệt hoa thường), "Blue" được khai báo thêm.
        assertThat(v.getVariantKey()).startsWith("1965809232457273-");
        assertThat(created.options()).containsEntry(COLOR, "Blue").containsEntry(CAPACITY, "128 GB");
        // Outbox: bản chụp variant và bản chụp sản phẩm gốc (có variant mới).
        ProductUpserted parent = lastUpserted(IPHONE);
        assertThat(parent.getVariantsList()).hasSize(13);
        assertThat(lastUpserted(Long.valueOf(created.id())).getParentId()).isEqualTo(String.valueOf(IPHONE));

        assertThatThrownBy(() -> variants.createVariant(IPHONE, new CreateVariantRequest(null, "IP16PM-BLUE-128-B", null,
                null, null, null, List.of(new OptionSelection(String.valueOf(CAPACITY), "128 GB"), new OptionSelection(String.valueOf(COLOR), "blue")))))
                .isInstanceOf(ConflictException.class);
        assertThatThrownBy(() -> variants.createVariant(IPHONE, new CreateVariantRequest(null, "ip16pm-blue-128", null,
                null, null, null, List.of(new OptionSelection(String.valueOf(COLOR), "Red"), new OptionSelection(String.valueOf(CAPACITY), "2 TB")))))
                .isInstanceOf(ConflictException.class).hasMessageContaining("sku");
        assertThatThrownBy(() -> variants.createVariant(IPHONE, new CreateVariantRequest(null, "IP16PM-RED", null,
                null, null, null, List.of(new OptionSelection(String.valueOf(COLOR), "Red")))))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("same options");
    }

    @Test
    void createProductWithImagesAttributesThenUpdateAndDelete() {
        var created = productService.createProduct(new CreateProductRequest("Đồng hồ Test", null, "WATCH-1", "12345678",
                new BigDecimal("1000"), "usd", "mô tả", null, "7", true, null, List.of("c1", "c2"),
                List.of(new CreateProductRequest.ImageRequest("900", "https://img/a.jpg", 1),
                        new CreateProductRequest.ImageRequest("901", "https://img/b.jpg", 2)),
                "901", List.of(new CreateProductRequest.AttributeRequest(String.valueOf(PAGES), "320", null)), List.of()), null);

        assertThat(created.getSlug()).isEqualTo("dong-ho-test");
        assertThat(created.getStatus()).isEqualTo(ProductStatus.ACTIVE);
        assertThat(created.getCurrency()).isEqualTo("USD");
        assertThat(created.getThumbnail()).isEqualTo("https://img/b.jpg");
        assertThat(created.getCategory()).extracting(ProductCategoryDTO::getCategoryId).containsExactly("c1", "c2");
        assertThat(created.getAttribute()).singleElement().satisfies(a -> assertThat(a.getValueNumber()).isEqualByComparingTo("320"));
        assertThat(lastUpserted(Long.valueOf(created.getId())).getStatus()).isEqualTo("ACTIVE");

        assertThatThrownBy(() -> productService.createProduct(minimal("x", null, "watch-1", List.of("c1")), null))
                .isInstanceOf(ConflictException.class).hasMessageContaining("sku");
        assertThatThrownBy(() -> productService.createProduct(minimal("y", "dong-ho-test", null, List.of("c1")), null))
                .isInstanceOf(ConflictException.class).hasMessageContaining("slug");
        assertThatThrownBy(() -> productService.createProduct(minimal("z", null, null, List.of("missing")), null))
                .isInstanceOf(BadRequestException.class);
        assertThat(productService.createProduct(minimal("Đồng hồ Test", null, null, List.of("c1")), null).getSlug())
                .startsWith("dong-ho-test-");

        var updated = productService.updateProduct(new UpdateProductRequest(created.getId(), created.getVersion(), "Đồng hồ Mới",
                null, null, null, new BigDecimal("1200"), null, null, null, null, false, "900", List.of("c2", "c3")));
        assertThat(updated.getName()).isEqualTo("Đồng hồ Mới");
        assertThat(updated.getPrice()).isEqualByComparingTo("1200");
        assertThat(updated.getCurrency()).isEqualTo("USD");
        assertThat(updated.getThumbnail()).isEqualTo("https://img/a.jpg");
        assertThat(updated.getCategory()).extracting(ProductCategoryDTO::getCategoryId).containsExactly("c2", "c3");
        assertThatThrownBy(() -> productService.updateProduct(new UpdateProductRequest(created.getId(), created.getVersion(),
                "cũ", null, null, null, null, null, null, null, null, null, null, null)))
                .isInstanceOf(ConflictException.class).hasMessageContaining("version");

        categoryService.addCategoryToProduct(Long.valueOf(created.getId()), "c4");
        assertThatThrownBy(() -> categoryService.addCategoryToProduct(Long.valueOf(created.getId()), "c4")).isInstanceOf(ConflictException.class);
        imageService.deleteProductImage(Long.valueOf(created.getId()), 900L);
        assertThat(products.findById(Long.valueOf(created.getId())).orElseThrow().getThumbnail()).isEqualTo(901L);

        assertThat(productService.changeStatus(Long.valueOf(created.getId()), ProductStatus.INACTIVE).getStatus()).isEqualTo(ProductStatus.INACTIVE);
        productService.deleteProduct(Long.valueOf(created.getId()));
        assertThat(products.findById(Long.valueOf(created.getId())).orElseThrow().getStatus()).isEqualTo(ProductStatus.DELETED);
        assertThat(productService.createProduct(minimal("x", "dong-ho-test", null, List.of("c1")), null).getSlug()).isEqualTo("dong-ho-test");
    }

    @Test
    void activatingRequiresPriceAndDeletingParentDeletesVariants() {
        var noPrice = productService.createProduct(new CreateProductRequest("No price", null, null, null, null, null, null,
                null, null, false, "INACTIVE", List.of("c1"), null, null, null, null), null);
        assertThatThrownBy(() -> productService.changeStatus(Long.valueOf(noPrice.getId()), ProductStatus.ACTIVE))
                .isInstanceOf(BadRequestException.class);

        productService.deleteProduct(IPHONE);
        assertThat(products.findVariants(IPHONE)).allSatisfy(v -> assertThat(v.getStatus()).isEqualTo(ProductStatus.DELETED));
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED) // mỗi lệnh lỗi tự rollback, không làm hỏng transaction chung
    void databaseRejectsInvalidCombinations() {
        assertThatThrownBy(() -> jdbc.update("""
                INSERT INTO variant_option_combination VALUES (1, 772266622382519, 369334726608713, 1865809232457271, 1965809232457273, 9)"""))
                .isInstanceOf(DataIntegrityViolationException.class);
        assertThatThrownBy(() -> jdbc.update("""
                INSERT INTO products (id, name, parent_id, created_by, updated_by) VALUES (2, 'x', 772266622382519, 't', 't')"""))
                .isInstanceOf(DataIntegrityViolationException.class);
        String key = jdbc.queryForObject("SELECT variant_key FROM products WHERE id = 772266622382519", String.class);
        assertThatThrownBy(() -> jdbc.update("""
                INSERT INTO products (id, name, parent_id, variant_key, created_by, updated_by) VALUES (3, 'x', ?, ?, 't', 't')""",
                IPHONE, key))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void specificationsRoundTripAndBumpVersion() {
        var before = productService.getProductDetailById(IPHONE);
        var groups = List.of(new ChangeSpecificationsRequest.Group("Màn hình",
                List.of(new ChangeSpecificationsRequest.Item("Kích thước", "6.9 inch"))));

        var after = productService.changeSpecifications(IPHONE, new ChangeSpecificationsRequest(before.getVersion(), groups));

        assertThat(after.getSpecifications()).containsExactly(new Specifications.Group("Màn hình",
                List.of(new Specifications.Item("Kích thước", "6.9 inch"))));
        assertThat(after.getVersion()).isGreaterThan(before.getVersion());
        assertThatThrownBy(() -> productService.changeSpecifications(IPHONE,
                new ChangeSpecificationsRequest(before.getVersion(), List.of())))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void databaseRejectsInvalidSpecifications() {
        assertThatThrownBy(() -> jdbc.update("UPDATE products SET specifications = '{}'::jsonb WHERE id = ?", IPHONE))
                .isInstanceOf(DataIntegrityViolationException.class);
        assertThatThrownBy(() -> jdbc.update("""
                UPDATE products SET specifications = '[{"name":null,"items":[]}]'::jsonb WHERE id = 772266622382519"""))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void databaseEnforcesSingleValueAndAllowedOptionsForAttributes() {
        // ADR 0033: thuộc tính không phải MULTI_SELECT chỉ một giá trị mỗi sản phẩm; có danh sách cho phép thì giá trị
        // phải nằm trong đó. Trigger kiểm lúc commit nên mỗi lệnh autocommit được kiểm ngay.
        jdbc.update("""
                INSERT INTO product_attribute (id, name, data_type, created_at, created_by, updated_at, updated_by)
                VALUES (91, 'Phong cách test', 'MULTI_SELECT', now(), 't', now(), 't')""");
        jdbc.update("INSERT INTO product_attribute_option (id, product_attribute_id, value) VALUES (92, 91, 'Thể thao'), (93, 91, 'Hàn Quốc')");
        try {
            jdbc.update("INSERT INTO product_attribute_value (id, product_id, product_attribute_id, value) VALUES (94, ?, 91, 'Thể thao')",
                    IPHONE);
            jdbc.update("INSERT INTO product_attribute_value (id, product_id, product_attribute_id, value) VALUES (95, ?, 91, 'Hàn Quốc')",
                    IPHONE);
            assertThatThrownBy(() -> jdbc.update("""
                    INSERT INTO product_attribute_value (id, product_id, product_attribute_id, value) VALUES (96, ?, 91, 'Cổ điển')""",
                    IPHONE))
                    .isInstanceOf(DataIntegrityViolationException.class);
            assertThatThrownBy(() -> jdbc.update("UPDATE product_attribute SET data_type = 'TEXT' WHERE id = 91"))
                    .isInstanceOf(DataIntegrityViolationException.class);

            jdbc.update("INSERT INTO product_attribute_value (id, product_id, product_attribute_id, value) VALUES (97, ?, ?, '100')",
                    IPHONE, PAGES);
            assertThatThrownBy(() -> jdbc.update("""
                    INSERT INTO product_attribute_value (id, product_id, product_attribute_id, value) VALUES (98, ?, ?, '200')""",
                    IPHONE, PAGES))
                    .isInstanceOf(DataIntegrityViolationException.class);
        } finally {
            jdbc.update("DELETE FROM product_attribute_value WHERE id IN (94, 95, 96, 97, 98)");
            jdbc.update("DELETE FROM product_attribute WHERE id = 91");
        }
    }

    @Test
    void auditColumnsAreStampedOnCreateAndUpdate() {
        signIn("seller-1");
        var created = productService.createProduct(minimal("Audit test", null, null, List.of("c1")), null);
        entityManager.flush();
        Audit before = audit(Long.valueOf(created.getId()));
        assertThat(before.createdBy()).isEqualTo("seller-1");
        assertThat(before.updatedBy()).isEqualTo("seller-1");
        assertThat(before.createdAt()).isNotNull();
        Instant backdated = backdateUpdatedAt(Long.valueOf(created.getId()));

        signIn("seller-2");
        productService.updateProduct(new UpdateProductRequest(created.getId(), created.getVersion(), "Audit test 2",
                null, null, null, null, null, null, null, null, null, null, null));
        entityManager.flush();

        Audit after = audit(Long.valueOf(created.getId()));
        assertThat(after.createdBy()).isEqualTo("seller-1");
        assertThat(after.createdAt()).isEqualTo(before.createdAt());
        assertThat(after.updatedAt()).isAfter(backdated);
        assertThat(after.version()).isGreaterThan(before.version());
        assertThat(after.updatedBy()).isEqualTo("seller-2");
    }

    @Test
    void auditFallsBackToTheSystemAuditorWithoutAUser() {
        var created = productService.createProduct(minimal("Audit job", null, null, List.of("c1")), null);
        entityManager.flush();

        Audit audit = audit(Long.valueOf(created.getId()));
        assertThat(audit.createdBy()).isEqualTo("catalog-test");
        assertThat(audit.updatedBy()).isEqualTo("catalog-test");
    }

    @Test
    void addingOnlyAnImageTouchesTheProductRow() {
        var created = productService.createProduct(new CreateProductRequest("Ảnh test", null, null, null,
                new BigDecimal("1"), "USD", null, null, null, false, null, List.of("c1"),
                List.of(new CreateProductRequest.ImageRequest("950", "https://img/a.jpg", 1)), "950", null, null), null);
        entityManager.flush();
        Audit before = audit(Long.valueOf(created.getId()));
        Instant backdated = backdateUpdatedAt(Long.valueOf(created.getId()));

        // Ảnh đại diện vẫn là 950: chỉ product_images có dòng mới, không cột nào của products đổi.
        imageService.addProductImage(new ProductImageDTO("951", created.getId(), "https://img/b.jpg", 2, false));
        entityManager.flush();

        Audit after = audit(Long.valueOf(created.getId()));
        assertThat(after.version()).isGreaterThan(before.version());
        assertThat(after.updatedAt()).isAfter(backdated);
        assertThat(after.updatedBy()).isEqualTo(before.updatedBy());
    }

    @Test
    void changingOnlyAnAttributeValueInPlaceTouchesTheProductRow() {
        var created = productService.createProduct(new CreateProductRequest("Sách test", null, null, null,
                new BigDecimal("1"), "USD", null, null, null, false, null, List.of("c1"), null, null,
                List.of(new CreateProductRequest.AttributeRequest(String.valueOf(PAGES), "320", null)), null), null);
        entityManager.flush();
        Audit before = audit(Long.valueOf(created.getId()));
        Instant backdated = backdateUpdatedAt(Long.valueOf(created.getId()));

        // Thuộc tính một giá trị: adapter sửa dòng product_attribute_value tại chỗ, collection không thêm/bớt phần tử.
        attributeValues.updateAttributeValue(ProductAttributeValueRequest.builder()
                .attribute(String.valueOf(PAGES)).product(created.getId()).value("400").build());
        entityManager.flush();

        Audit after = audit(Long.valueOf(created.getId()));
        assertThat(after.version()).isGreaterThan(before.version());
        assertThat(after.updatedAt()).isAfter(backdated);
    }

    private record Audit(Instant createdAt, String createdBy, Instant updatedAt, String updatedBy, long version) {
    }

    private Audit audit(Long productId) {
        return jdbc.queryForObject("""
                SELECT created_at, created_by, updated_at, updated_by, version FROM products WHERE id = ?""",
                (rs, i) -> new Audit(rs.getObject("created_at", OffsetDateTime.class).toInstant(), rs.getString("created_by"),
                        rs.getObject("updated_at", OffsetDateTime.class).toInstant(), rs.getString("updated_by"),
                        rs.getLong("version")),
                productId);
    }

    /**
     * Lùi updated_at về một ngày trước rồi bỏ persistence context, để lần ghi sau so được mà không phụ thuộc đồng hồ
     * thật (hai lần ghi trong cùng micro giây vẫn phân biệt được).
     */
    private Instant backdateUpdatedAt(Long productId) {
        jdbc.update("UPDATE products SET updated_at = updated_at - interval '1 day' WHERE id = ?", productId);
        entityManager.clear();
        return audit(productId).updatedAt();
    }

    private static void signIn(String userId) {
        SecurityContextHolder.getContext().setAuthentication(new TestingAuthenticationToken(userId, "n/a", "ROLE_ADMIN"));
    }

    private ProductUpserted lastUpserted(Long productId) {
        byte[] payload = jdbc.queryForObject("""
                SELECT payload FROM outbox WHERE aggregateid = ? AND type LIKE '%ProductUpserted'
                ORDER BY created_at DESC, id DESC LIMIT 1""", byte[].class, String.valueOf(productId));
        try {
            return ProductUpserted.parseFrom(payload);
        } catch (Exception notPlain) {
            try {
                return Any.parseFrom(payload).unpack(ProductUpserted.class);
            } catch (Exception e) {
                throw new IllegalStateException(e);
            }
        }
    }

    private static CreateProductRequest minimal(String name, String slug, String sku, List<String> categories) {
        return new CreateProductRequest(name, slug, sku, null, new BigDecimal("1"), "USD", null, null, null, false, null,
                categories, null, null, null, null);
    }
}
