--liquibase formatted sql

--changeset product-service:0001-products splitStatements:false
-- Write model của catalog (ADR 0030). Postgres là nguồn sự thật, giữ dữ liệu chuẩn hoá và mọi ràng buộc toàn vẹn;
-- trang chi tiết đọc read model Mongo, tìm kiếm/lọc/facet đọc Elasticsearch của search-service.
--
--   products                  sản phẩm gốc (parent_id NULL) và variant (parent_id = sản phẩm gốc, đúng một cấp)
--   attribute_group           nhóm hiển thị của thông số ("Màn hình", "Pin") (ADR 0033)
--   product_attribute         định nghĩa thuộc tính mô tả (EAV có kiểu): code, kiểu dữ liệu, đơn vị, cờ lọc/tìm
--   product_attribute_option  giá trị cho phép của thuộc tính TEXT/MULTI_SELECT (ADR 0033)
--   product_attribute_value   giá trị thuộc tính của từng sản phẩm; một giá trị cho mỗi (sản phẩm, thuộc tính),
--                             trừ MULTI_SELECT
--   category_attribute        mẫu thông số theo danh mục của catalog-service (ADR 0033)
--   variant_option            trục variant dùng chung (Color, Size, Capacity)
--   variant_option_value      giá trị được phép của một trục trên một sản phẩm gốc (Black, 128 GB)
--   variant_option_combination  variant chọn đúng một giá trị trên mỗi trục; FK ba cột bảo đảm giá trị thuộc
--                             cùng trục và cùng sản phẩm gốc với variant
--   product_view              lượt xem sản phẩm, partition theo tháng (ADR 0032)
--
-- Giá: products.price là giá niêm yết gốc do catalog nhập (kèm currency). Giá bán theo bảng giá, lịch sử giá,
-- khuyến mãi thuộc pricing-service (seed từ ProductUpserted, phát PriceChanged vào read model).

CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public;

CREATE TABLE products (
    id             bigint       NOT NULL, 
    parent_id      bigint,
    name           varchar(255) NOT NULL,
    slug           varchar(255),
    sku            varchar(64),
    gtin           varchar(14),
    description    text,
    has_variant    boolean      NOT NULL DEFAULT false,
    is_featured    boolean      NOT NULL DEFAULT false,
    price          numeric(19,4), 
    currency       character(3),
    brand          bigint,       
    thumbnail      bigint,        
    supplier       varchar(255),
    -- Người bán sở hữu sản phẩm: subject (sub) trong JWT Keycloak của SELLER đã tạo sản phẩm. Variant mang cùng owner
    -- với sản phẩm gốc. NULL nghĩa là sản phẩm của sàn (seed, hoặc do ADMIN tạo): chỉ ADMIN được sửa.
    owner_id       varchar(64),
    status         varchar(16)  NOT NULL DEFAULT 'INACTIVE',
    -- Variant: id các variant_option_value đã chọn, sắp tăng dần, nối bằng '-'. Unique trong cùng sản phẩm gốc
    -- nên hai variant không thể trùng tổ hợp (Black/128 GB).
    variant_key    varchar(255),
    -- ADR 0033: thông số tự do chỉ để hiển thị (bảng thông số dài dán từ nhà sản xuất), ngoài mẫu thuộc tính của danh
    -- mục. Không lọc, không so sánh, không dịch theo thuộc tính: thứ cần những việc đó phải là product_attribute (EAV).
    -- Dạng: [{"name": "Màn hình" | null, "items": [{"name": "Kích thước", "value": "6.7 inch"}]}]; domain kiểm chi tiết.
    specifications jsonb        NOT NULL DEFAULT '[]'::jsonb,
    version        bigint       NOT NULL DEFAULT 0,
    -- Người tạo/sửa do auditing điền (ProductEntity extends BaseEntity), như product_attribute.
    created_at     timestamptz  NOT NULL DEFAULT now(),
    created_by     varchar(255) NOT NULL,
    updated_at     timestamptz  NOT NULL DEFAULT now(),
    updated_by     varchar(255) NOT NULL,
    -- Cột phụ cho FK "variant chỉ treo dưới sản phẩm gốc" (không map vào JPA).
    root_marker    boolean GENERATED ALWAYS AS (CASE WHEN parent_id IS NULL THEN true END) STORED,
    parent_marker  boolean GENERATED ALWAYS AS (CASE WHEN parent_id IS NOT NULL THEN true END) STORED,
    CONSTRAINT products_pkey PRIMARY KEY (id),
    CONSTRAINT products_id_parent_key UNIQUE (id, parent_id),
    CONSTRAINT products_id_root_key UNIQUE (id, root_marker),
    -- parent_id phải trỏ tới một sản phẩm gốc: variant lồng variant bị chặn ngay ở DB.
    CONSTRAINT fk_products_parent FOREIGN KEY (parent_id, parent_marker) REFERENCES products (id, root_marker),
    CONSTRAINT products_not_own_parent CHECK (parent_id IS NULL OR parent_id <> id),
    CONSTRAINT products_variant_is_leaf CHECK (parent_id IS NULL OR has_variant = false),
    CONSTRAINT products_variant_key_only_on_variant CHECK (variant_key IS NULL OR parent_id IS NOT NULL),
    CONSTRAINT products_price_currency_check CHECK (price IS NULL OR currency IS NOT NULL),
    CONSTRAINT products_price_non_negative CHECK (price IS NULL OR price >= 0),
    CONSTRAINT products_currency_format CHECK (currency IS NULL OR currency ~ '^[A-Z]{3}$'),
    CONSTRAINT products_gtin_format CHECK (gtin IS NULL OR gtin ~ '^[0-9]{8,14}$'),
    CONSTRAINT products_status_check CHECK (status IN ('ACTIVE', 'INACTIVE', 'DELETED')),
    CONSTRAINT products_specifications_array CHECK (jsonb_typeof(specifications) = 'array'),
    -- Trần kích thước để một sản phẩm không làm phình read model và payload trang chi tiết.
    CONSTRAINT products_specifications_size CHECK (octet_length(specifications::text) <= 65536),
    -- Thông số thuộc về sản phẩm gốc; biến thể dùng chung của cha.
    CONSTRAINT products_specifications_root_only CHECK (parent_id IS NULL OR specifications = '[]'::jsonb)
);
-- SKU không phân biệt hoa thường và không dùng lại kể cả khi đã xoá mềm (đơn hàng cũ còn tham chiếu).
CREATE UNIQUE INDEX products_sku_key ON products (lower(sku)) WHERE sku IS NOT NULL;
-- Slug và GTIN chỉ unique giữa các sản phẩm chưa xoá: xoá mềm xong thì dùng lại được.
CREATE UNIQUE INDEX products_slug_key ON products (slug) WHERE slug IS NOT NULL AND status <> 'DELETED';
CREATE UNIQUE INDEX products_gtin_key ON products (gtin) WHERE gtin IS NOT NULL AND status <> 'DELETED';
CREATE UNIQUE INDEX products_variant_key ON products (parent_id, variant_key)
    WHERE variant_key IS NOT NULL AND status <> 'DELETED';
CREATE INDEX idx_products_parent_id ON products (parent_id) WHERE parent_id IS NOT NULL;
CREATE INDEX idx_products_brand ON products (brand) WHERE brand IS NOT NULL;
-- Tra cứu ở back-office (tên chứa từ khoá). Storefront tìm kiếm qua search-service.
CREATE INDEX idx_products_name_trgm ON products USING gin (lower(name) public.gin_trgm_ops);

CREATE TABLE product_categories (
    id            bigint      NOT NULL,
    product_id    bigint      NOT NULL,
    category_id   varchar(32) NOT NULL, -- id danh mục ở catalog-service
    display_order integer     NOT NULL DEFAULT 0,
    CONSTRAINT product_categories_pkey PRIMARY KEY (id),
    CONSTRAINT product_categories_product_category_key UNIQUE (product_id, category_id),
    CONSTRAINT fk_product_categories_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
);
CREATE INDEX idx_product_categories_category ON product_categories (category_id, product_id);

CREATE TABLE product_images (
    id            bigint        NOT NULL, -- id media do media-service cấp
    product_id    bigint        NOT NULL,
    image_path    varchar(1024) NOT NULL,
    display_order integer       NOT NULL DEFAULT 0,
    is_default    boolean       NOT NULL DEFAULT false,
    CONSTRAINT product_images_pkey PRIMARY KEY (id),
    CONSTRAINT fk_product_images_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
);
CREATE INDEX idx_product_images_product_id ON product_images (product_id, display_order);
CREATE UNIQUE INDEX product_images_one_default ON product_images (product_id) WHERE is_default;

-- Nhóm hiển thị của thông số ("Màn hình", "Pin", "Chất liệu & kiểu dáng").
CREATE TABLE attribute_group (
    id            bigint       NOT NULL,
    name          varchar(255) NOT NULL,
    display_order integer      NOT NULL DEFAULT 0,
    created_at    timestamptz  NOT NULL,
    created_by    varchar(255) NOT NULL,
    updated_at    timestamptz  NOT NULL,
    updated_by    varchar(255) NOT NULL,
    CONSTRAINT attribute_group_pkey PRIMARY KEY (id),
    CONSTRAINT attribute_group_name_not_blank CHECK (btrim(name) <> '')
);
CREATE UNIQUE INDEX attribute_group_name_key ON attribute_group (lower(name));

CREATE TABLE product_attribute (
    id            bigint       NOT NULL,
    code          varchar(64),  -- khoá ổn định dùng trong URL lọc và chỉ mục tìm kiếm ("ram", "made_in")
    name          varchar(255) NOT NULL,
    data_type     varchar(16)  NOT NULL DEFAULT 'TEXT',
    unit          varchar(16),  -- đơn vị cho NUMBER (GB, g, cm)
    is_filterable boolean      NOT NULL DEFAULT false, -- thành facet/bộ lọc ở storefront
    is_searchable boolean      NOT NULL DEFAULT false, -- đưa giá trị vào văn bản tìm kiếm
    group_id      bigint,
    display_order integer      NOT NULL DEFAULT 0,
    created_at    timestamptz  NOT NULL,
    created_by    varchar(255) NOT NULL,
    updated_at    timestamptz  NOT NULL,
    updated_by    varchar(255) NOT NULL,
    CONSTRAINT product_attribute_pkey PRIMARY KEY (id),
    -- Xoá nhóm thì thuộc tính trong nhóm thành "không nhóm", không mất thuộc tính.
    CONSTRAINT fk_product_attribute_group FOREIGN KEY (group_id) REFERENCES attribute_group (id) ON DELETE SET NULL,
    CONSTRAINT product_attribute_data_type_check CHECK (data_type IN ('TEXT', 'NUMBER', 'BOOLEAN', 'MULTI_SELECT')),
    CONSTRAINT product_attribute_code_format CHECK (code IS NULL OR code ~ '^[a-z][a-z0-9_]{0,63}$'),
    -- Thuộc tính lọc được phải có code (đó là khoá facet trong search-service).
    CONSTRAINT product_attribute_filterable_needs_code CHECK (is_filterable = false OR code IS NOT NULL)
);
CREATE UNIQUE INDEX product_attribute_code_key ON product_attribute (code) WHERE code IS NOT NULL;
CREATE UNIQUE INDEX product_attribute_name_key ON product_attribute (lower(name));
CREATE INDEX idx_product_attribute_group ON product_attribute (group_id);

-- Giá trị cho phép của thuộc tính TEXT/MULTI_SELECT. Thuộc tính có danh sách này thì chỉ nhận giá trị trong danh sách.
CREATE TABLE product_attribute_option (
    id                   bigint       NOT NULL,
    product_attribute_id bigint       NOT NULL,
    value                varchar(255) NOT NULL,
    display_order        integer      NOT NULL DEFAULT 0,
    CONSTRAINT product_attribute_option_pkey PRIMARY KEY (id),
    CONSTRAINT product_attribute_option_value_not_blank CHECK (btrim(value) <> ''),
    CONSTRAINT fk_product_attribute_option_attribute FOREIGN KEY (product_attribute_id)
        REFERENCES product_attribute (id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX product_attribute_option_value_key ON product_attribute_option (product_attribute_id, lower(value));

CREATE TABLE product_attribute_value (
    id                   bigint        NOT NULL,
    product_id           bigint        NOT NULL,
    product_attribute_id bigint        NOT NULL,
    value                varchar(1024) NOT NULL, -- dạng chuẩn để hiển thị/so khớp
    value_number         numeric,                -- có khi thuộc tính kiểu NUMBER: lọc theo khoảng
    CONSTRAINT product_attribute_value_pkey PRIMARY KEY (id),
    CONSTRAINT fk_product_attribute_value_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE,
    CONSTRAINT fk_product_attribute_value_product_attribute FOREIGN KEY (product_attribute_id)
        REFERENCES product_attribute (id)
);
-- Một sản phẩm có thể mang nhiều giá trị của cùng thuộc tính MULTI_SELECT, nhưng không trùng giá trị.
CREATE UNIQUE INDEX product_attribute_value_product_attribute_value_key
    ON product_attribute_value (product_id, product_attribute_id, lower(value));
CREATE INDEX idx_product_attribute_value_attr_value ON product_attribute_value (product_attribute_id, value);
CREATE INDEX idx_product_attribute_value_attr_number ON product_attribute_value (product_attribute_id, value_number)
    WHERE value_number IS NOT NULL;

-- Ràng buộc qua nhiều dòng mà CHECK không diễn đạt được: thuộc tính không phải MULTI_SELECT chỉ có một giá trị trên
-- mỗi sản phẩm, và thuộc tính có danh sách giá trị cho phép chỉ nhận giá trị trong danh sách. Kiểm lúc commit
-- (DEFERRABLE) để service thay giá trị cũ bằng giá trị mới trong cùng transaction.
CREATE FUNCTION product_attribute_value_check() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
    attr_type   varchar(16);
    value_count integer;
BEGIN
    SELECT data_type INTO attr_type FROM product_attribute WHERE id = NEW.product_attribute_id;
    IF attr_type <> 'MULTI_SELECT' THEN
        SELECT count(*) INTO value_count FROM product_attribute_value
        WHERE product_id = NEW.product_id AND product_attribute_id = NEW.product_attribute_id;
        IF value_count > 1 THEN
            RAISE EXCEPTION 'attribute % accepts a single value per product', NEW.product_attribute_id
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;
    IF EXISTS (SELECT 1 FROM product_attribute_option WHERE product_attribute_id = NEW.product_attribute_id)
       AND NOT EXISTS (SELECT 1 FROM product_attribute_option
                       WHERE product_attribute_id = NEW.product_attribute_id AND lower(value) = lower(NEW.value)) THEN
        RAISE EXCEPTION 'value % is not an allowed option of attribute %', NEW.value, NEW.product_attribute_id
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER product_attribute_value_check
    AFTER INSERT OR UPDATE ON product_attribute_value
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION product_attribute_value_check();

-- Đổi một thuộc tính khỏi MULTI_SELECT khi đã có sản phẩm mang nhiều giá trị sẽ làm dữ liệu sai kiểu: chặn.
CREATE FUNCTION product_attribute_type_check() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.data_type <> 'MULTI_SELECT' AND EXISTS (
        SELECT 1 FROM product_attribute_value WHERE product_attribute_id = NEW.id
        GROUP BY product_id HAVING count(*) > 1) THEN
        RAISE EXCEPTION 'attribute % has products with several values', NEW.id USING ERRCODE = 'check_violation';
    END IF;
    RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER product_attribute_type_check
    AFTER UPDATE OF data_type ON product_attribute
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION product_attribute_type_check();

-- Mẫu thông số của danh mục: thuộc tính nào áp dụng cho sản phẩm trong danh mục, có bắt buộc không, thứ tự trong form.
-- category_id là id ở catalog-service (database per service, không có FK); service kiểm danh mục tồn tại khi ghi.
CREATE TABLE category_attribute (
    category_id          varchar(32) NOT NULL,
    product_attribute_id bigint      NOT NULL,
    is_required          boolean     NOT NULL DEFAULT false,
    display_order        integer     NOT NULL DEFAULT 0,
    CONSTRAINT category_attribute_pkey PRIMARY KEY (category_id, product_attribute_id),
    CONSTRAINT fk_category_attribute_attribute FOREIGN KEY (product_attribute_id)
        REFERENCES product_attribute (id) ON DELETE CASCADE
);
CREATE INDEX idx_category_attribute_attribute ON category_attribute (product_attribute_id);

CREATE TABLE variant_option (
    id   bigint       NOT NULL,
    name varchar(255) NOT NULL,
    CONSTRAINT variant_option_pkey PRIMARY KEY (id)
);
CREATE UNIQUE INDEX variant_option_name_key ON variant_option (lower(name));

CREATE TABLE variant_option_value (
    id                bigint       NOT NULL,
    product_id        bigint       NOT NULL, 
    variant_option_id bigint       NOT NULL,
    value             varchar(255) NOT NULL,
    display_order     integer      NOT NULL DEFAULT 0,
    CONSTRAINT variant_option_value_pkey PRIMARY KEY (id),
    -- Đích của FK ba cột từ variant_option_combination.
    CONSTRAINT variant_option_value_ref_key UNIQUE (id, variant_option_id, product_id),
    CONSTRAINT fk_variant_option_value_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE,
    CONSTRAINT fk_variant_option_value_variant_option FOREIGN KEY (variant_option_id) REFERENCES variant_option (id)
);
CREATE UNIQUE INDEX variant_option_value_key ON variant_option_value (product_id, variant_option_id, lower(value));
CREATE INDEX idx_variant_option_value_variant_option_id ON variant_option_value (variant_option_id);

CREATE TABLE variant_option_combination (
    id                      bigint  NOT NULL,
    variant_id              bigint  NOT NULL,
    parent_id               bigint  NOT NULL,
    variant_option_id       bigint  NOT NULL,
    variant_option_value_id bigint  NOT NULL,
    display_order           integer NOT NULL DEFAULT 0,
    CONSTRAINT variant_option_combination_pkey PRIMARY KEY (id),
    -- Mỗi variant chọn đúng một giá trị trên mỗi trục.
    CONSTRAINT variant_option_combination_axis_key UNIQUE (variant_id, variant_option_id),
    -- variant_id phải là variant của parent_id.
    CONSTRAINT fk_variant_option_combination_variant FOREIGN KEY (variant_id, parent_id)
        REFERENCES products (id, parent_id) ON DELETE CASCADE,
    -- Giá trị phải thuộc đúng trục và đúng sản phẩm gốc của variant.
    CONSTRAINT fk_variant_option_combination_value FOREIGN KEY (variant_option_value_id, variant_option_id, parent_id)
        REFERENCES variant_option_value (id, variant_option_id, product_id)
);
CREATE INDEX idx_variant_option_combination_value ON variant_option_combination (variant_option_value_id);
CREATE INDEX idx_variant_option_combination_parent ON variant_option_combination (parent_id);

-- product_view ghi một hàng cho mỗi lượt xem sản phẩm: bảng ghi thêm tăng nhanh nhất của service, không ai sửa hay
-- tham chiếu tới. Partition RANGE theo tháng của viewed_at để index nhỏ theo tháng và sau này bỏ lượt xem cũ bằng
-- DETACH/DROP partition thay vì DELETE hàng loạt.
-- PK phải chứa cột partition nên là (id, viewed_at); id vẫn là identity nên vẫn không trùng. Identity trên
-- bảng partition cần Postgres 17+ (Aurora 17.5, local và Testcontainers 18).

CREATE TABLE product_view (
    id         bigint GENERATED BY DEFAULT AS IDENTITY,
    product_id bigint       NOT NULL,
    view_by    varchar(255) NOT NULL,
    viewed_at  timestamptz  NOT NULL,
    CONSTRAINT product_view_pkey PRIMARY KEY (id, viewed_at)
) PARTITION BY RANGE (viewed_at);
CREATE INDEX idx_product_view_product ON product_view (product_id, viewed_at);
-- Lưới an toàn: job tạo partition ngừng chạy thì hàng vẫn ghi được; lần chạy sau chuyển chúng về partition tháng.
CREATE TABLE product_view_default PARTITION OF product_view DEFAULT;

-- Tạo partition tháng (UTC) cho bảng partition RANGE một cột thời gian, từ tháng cũ nhất còn nằm trong partition
-- DEFAULT (hoặc tháng hiện tại) tới months_ahead tháng sau. Hàng đã rơi vào DEFAULT thuộc khoảng của partition mới
-- được chuyển sang trước khi ATTACH. Idempotent, an toàn khi nhiều replica gọi cùng lúc; trả số partition đã tạo.
CREATE FUNCTION ensure_monthly_partitions(parent regclass, months_ahead int) RETURNS int
    LANGUAGE plpgsql
    SET search_path FROM CURRENT
AS $$
DECLARE
    nsp          text;
    rel          text;
    key_column   text;
    default_part regclass;
    oldest       timestamptz;
    month_start  timestamp;
    last_month   timestamp := date_trunc('month', now() AT TIME ZONE 'UTC') + make_interval(months => months_ahead);
    lo           timestamptz;
    hi           timestamptz;
    child        text;
    created      int := 0;
BEGIN
    SELECT n.nspname, c.relname INTO STRICT nsp, rel
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE c.oid = parent;
    SELECT a.attname INTO key_column
      FROM pg_partitioned_table pt
      JOIN pg_attribute a ON a.attrelid = pt.partrelid AND a.attnum = pt.partattrs[0]
     WHERE pt.partrelid = parent AND pt.partstrat = 'r' AND pt.partnatts = 1;
    IF key_column IS NULL THEN
        RAISE EXCEPTION 'table %.% is not range-partitioned by a single column', nsp, rel;
    END IF;
    -- Hai replica cùng chạy thì một bên chờ, rồi thấy partition đã có và bỏ qua.
    PERFORM pg_advisory_xact_lock(hashtext(nsp || '.' || rel || ':partitions'));

    SELECT c.oid::regclass INTO default_part
      FROM pg_inherits i JOIN pg_class c ON c.oid = i.inhrelid
     WHERE i.inhparent = parent AND pg_get_expr(c.relpartbound, c.oid) = 'DEFAULT';
    month_start := date_trunc('month', now() AT TIME ZONE 'UTC');
    IF default_part IS NOT NULL THEN
        EXECUTE format('SELECT min(%I) FROM %s', key_column, default_part) INTO oldest;
        IF oldest IS NOT NULL THEN
            month_start := least(month_start, date_trunc('month', oldest AT TIME ZONE 'UTC'));
        END IF;
    END IF;

    WHILE month_start <= last_month LOOP
        lo := month_start AT TIME ZONE 'UTC';
        hi := (month_start + interval '1 month') AT TIME ZONE 'UTC';
        child := format('%s_p%s', rel, to_char(month_start, 'YYYYMM'));
        IF to_regclass(format('%I.%I', nsp, child)) IS NULL THEN
            -- Tạo bảng rời rồi ATTACH (khoá SHARE UPDATE EXCLUSIVE trên bảng cha) thay vì PARTITION OF (ACCESS
            -- EXCLUSIVE), để không chặn đọc/ghi; index, PK, FK của bảng cha được tạo cho partition khi ATTACH.
            EXECUTE format('CREATE TABLE %I.%I (LIKE %s INCLUDING DEFAULTS INCLUDING CONSTRAINTS)', nsp, child, parent);
            IF default_part IS NOT NULL THEN
                -- SELECT * hợp lệ ở đây: bảng mới tạo bằng LIKE bảng cha nên cùng cột, cùng thứ tự với DEFAULT.
                EXECUTE format('WITH moved AS (DELETE FROM %s WHERE %I >= $1 AND %I < $2 RETURNING *) '
                                   'INSERT INTO %I.%I SELECT * FROM moved',
                               default_part, key_column, key_column, nsp, child)
                    USING lo, hi;
            END IF;
            EXECUTE format('ALTER TABLE %s ATTACH PARTITION %I.%I FOR VALUES FROM (%L) TO (%L)',
                           parent, nsp, child, lo, hi);
            created := created + 1;
        END IF;
        month_start := month_start + interval '1 month';
    END LOOP;
    RETURN created;
END
$$;

-- OutboxJanitor của libs/java/platform gọi định kỳ để luôn có sẵn partition 3 tháng tới.
CREATE FUNCTION maintain_partitions() RETURNS int
    LANGUAGE sql
    SET search_path FROM CURRENT
AS $$
    SELECT ensure_monthly_partitions('product_view', 3)
$$;

SELECT maintain_partitions();
