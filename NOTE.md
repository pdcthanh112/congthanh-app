# NOTE: cách khởi động project

File ghi chú cá nhân để bật lại project trên máy local. Mọi lệnh chạy từ thư mục gốc repo
(`~/Desktop/congthanh-app`) trừ khi ghi khác.

---

## 0. Chỉ cần test web ecommerce + admin (bản rút gọn)

Đây là phần dùng hằng ngày. Bỏ qua AI, data, lakehouse, observability.

1. Mở Docker Desktop, chờ biểu tượng cá voi báo "running".
2. Bật backend (container đã build rồi thì dùng `--no-build` cho nhanh):

   ```bash
   cd backend/app/ecommerce
   docker compose -f deploy/local/docker-compose.yaml --env-file .env \
     --profile apps-go --profile apps-java --profile apps-node --profile workflow up -d --no-build
   ```

   Lần đầu, hoặc sau khi sửa code backend, bỏ `--no-build` (hoặc `make up PROFILES="apps-go apps-java apps-node workflow"`).
   Muốn build lại một service: thêm `--build <tên-service>`, ví dụ `--build customer-service`.
   Các service Java khởi động mất 3 đến 4 phút.

3. Tiết kiệm RAM (nên làm nếu máy 16 GB): tắt các service web không dùng tới.

   ```bash
   docker stop congthanhapp-{fraud,ledger,loyalty,dispute,moderation,supplier,privacy,webhook,stored-value,subscription,returns}-service-1 congthanhapp-otel-collector-1
   ```

4. Storefront, tab terminal riêng, để mở: [http://localhost:3000](http://localhost:3000)

   ```bash
   cd frontend/ecommerce && npm run dev
   ```

5. Admin, tab terminal riêng, để mở: [http://localhost:3001](http://localhost:3001)

   ```bash
   cd frontend/management && npm start
   ```

6. Tài khoản (Keycloak realm `ecommerce`, seed trong `backend/app/ecommerce/platform/identity/keycloak/realms/ecommerce-realm.json`):
   - Admin: `admin@congthanh.vn` / `admin` (lần đầu bắt đổi mật khẩu).
   - Khách: `customer@congthanh.vn` (mật khẩu ở cùng file).
   - Keycloak console: [http://localhost:8180](http://localhost:8180) (admin/admin).

Kiểm tra container nào đang tắt:

```bash
docker ps -a --filter name=congthanhapp --filter status=exited --format '{{.Names}}'
```

Sau khi sleep máy: container Docker thường vẫn chạy, nhưng web app chạy trong terminal có thể đã tắt, và service Java
hay chết vì hết RAM. Chạy lại bước 2 (chỉ bật container đang tắt) và bước 4, 5. Nếu `docker ps` treo thì Quit Docker
Desktop, mở lại rồi làm lại.

---

## 1. Chuẩn bị lần đầu (một lần cho mỗi máy)

1. Docker Desktop: Settings → Resources, cấp RAM 10 đến 12 GB (stack đầy đủ cần nhiều hơn nữa, xem mục 3).
2. Sửa quyền file (máy này có nhiều file 600 khiến container không đọc được file mount):

   ```bash
   cd backend/app/ecommerce
   find . -path '*/node_modules' -prune -o -path ./.git -prune -o \( -type f -perm 600 -o -type d -perm 700 \) -print0 | xargs -0 chmod go+rX
   ```

3. Tạo file môi trường:
   - Backend: `cd backend/app/ecommerce && cp .env.example .env` (Makefile tự làm nếu chưa có).
   - Storefront: `frontend/ecommerce/.env.local` theo `.env.example` (đã có trên máy này).

4. Cài dependency frontend:

   ```bash
   (cd frontend/ecommerce && npm install)
   (cd frontend/management && npm install)
   ```

5. Nếu Postgres có dữ liệu cũ lệch migration (lỗi checksum Liquibase ở service Java) thì reset schema của service đó
   rồi khởi động lại container. Mất dữ liệu local của schema đó.

---

## 2. Platform ecommerce đầy đủ (`backend/app/ecommerce`)

Một Postgres, mỗi service một schema. Bật theo profile của `deploy/local/docker-compose.yaml`:

| Profile         | Gồm                                                                                                                                                        | Cổng chính                                      |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| (luôn bật)      | postgres, redis, kafka, schema-registry, kafka connect + Debezium, keycloak, apisix (gateway), api-docs, unleash, openfga, inventory, cart, otel-collector | 5432, 6379, 29092, 8180, 9080, 8099, 4242, 8089 |
| `apps-go`       | tax, shipping, webhook, privacy, pricing, search (+ elasticsearch), media, image (Rust), minio                                                             | 9200, 9000/9001                                 |
| `apps-java`     | product, order, payment, promotion, ledger, returns, stored-value, dispute, loyalty, subscription, checkout, mongo                                         | 5006 đến 5038                                   |
| `apps-node`     | catalog, customer, review, notification, message, storefront-bff, backoffice-bff, 2 GraphQL router, mailpit                                                | 4000, 4001, 8025 (mail)                         |
| `apps-python`   | translate, chatbot, commerce-mcp, supplier (Django), reconciliation, moderation, fraud, recommendation                                                     | 5017 đến 5039                                   |
| `workflow`      | temporal (saga checkout), temporal-ui                                                                                                                      | 7233, 8233                                      |
| `streaming`     | Flink jobmanager/taskmanager                                                                                                                               | 8091                                            |
| `analytics`     | clickhouse, scylla                                                                                                                                         | 8123, 9042                                      |
| `observability` | prometheus, tempo, loki, pyroscope, grafana                                                                                                                | 9090, 4040, **3000**                            |
| `ollama`        | LLM local cho chatbot                                                                                                                                      | 11434                                           |

Bật tất cả:

```bash
cd backend/app/ecommerce
make up PROFILES="apps-go apps-java apps-node apps-python workflow streaming analytics observability ollama"
```

Lưu ý:

- Grafana (`observability`) dùng cổng 3000, trùng storefront. Bật observability thì chạy storefront ở cổng khác:
  `npm run dev -- -p 3002` (khi đó đăng nhập báo sai redirect URI vì client `storefront-web` chỉ khai `localhost:3000`; thêm cổng mới vào Valid Redirect URIs trong Keycloak console).
- Chỉ hạ tầng, không build service: `make infra`.
- Dừng: `make down` (thiếu profile `apps-go`, `streaming`; dừng hết thì dùng
  `docker compose -f deploy/local/docker-compose.yaml --env-file .env --profile apps-go --profile apps-java --profile apps-node --profile apps-python --profile workflow --profile streaming --profile analytics --profile observability --profile ollama down`).
- Xem log: `make logs S=<tên-service>`. Danh sách lệnh: `make help`.
- Elasticsearch hay bị OOM khi RAM Docker dưới 12 GB, lúc đó tìm kiếm sản phẩm không chạy.

### Lakehouse / data (`deploy/local/docker-compose.lakehouse.yaml`)

Chạy sau khi stack lõi đã lên (cần ít nhất `apps-java` để có CDC):

```bash
cd backend/app/ecommerce
make lakehouse-up LAKEHOUSE_PROFILES="lakehouse airflow bi lineage ml catalog"
```

| Profile     | Gồm                                                                                        | Cổng                    |
| ----------- | ------------------------------------------------------------------------------------------ | ----------------------- |
| `lakehouse` | MinIO, Polaris (Iceberg catalog), Spark Connect, lake-stream, Trino, clickstream-collector | 8181, 15002, 8088, 5029 |
| `airflow`   | Airflow điều phối                                                                          | 8090                    |
| `bi`        | Superset                                                                                   | 8092                    |
| `lineage`   | Marquez + web                                                                              | 5100, 3100              |
| `ml`        | Feast                                                                                      | 6566                    |
| `catalog`   | OpenMetadata                                                                               | 8585                    |

Lệnh hay dùng: `make lakehouse-batch` (dbt silver/gold một lần), `make lakehouse-cdc` (đăng ký lại connector),
`make lakehouse-simulate SESSIONS=200` (clickstream giả), `make lakehouse-sql` (Trino CLI), `make lakehouse-stop`.

---

## 3. Các frontend khác

| Thư mục                            | Lệnh                                    | Ghi chú                                                            |
| ---------------------------------- | --------------------------------------- | ------------------------------------------------------------------ |
| `frontend/ecommerce`               | `npm run dev`                           | storefront, cổng 3000                                              |
| `frontend/management`              | `npm start`                             | admin Angular, cổng 3001, proxy `/api` `/graphql` sang APISIX 9080 |
| `frontend/microfrontend/app-shell` | `npm install && npm run dev`            | Next.js, mặc định cổng 3000 (trùng storefront, thêm `-- -p 3010`)  |
| `frontend/microfrontend/blog-app`  | `npm install && npm run dev -- -p 3011` | Next.js                                                            |
| `frontend/microfrontend/store-app` | `npm install && npm run dev`            | Vite                                                               |
| `desktop/staff`                    | `npm install && npm start`              | Electron (POS nhân viên)                                           |
| `mobile/shipping`                  | `npm install && npm start`              | Expo (React Native)                                                |
| `mobile/ecommerce`                 | `flutter pub get && flutter run`        | Flutter                                                            |

---

## 4. Dự án thử nghiệm độc lập (không nối với platform)

Không có trong CI. Mỗi thư mục có cách chạy riêng, xem README của nó nếu có.

| Thư mục                                         | Cách chạy                                                                                                                                                                                                               |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ai/chatbot`                                    | Notebook `PreTrain.ipynb`, `LLM_LangChain`, `rag-langchain` (`pip install -r rag-langchain/requirments.txt`, chạy code trong `src`)                                                                                     |
| `ai/face-recognition`                           | Thư viện deepface: `pip install -e .`, test bằng `make test`                                                                                                                                                            |
| `ai/resume-screening`                           | `python Complete_Code.py` hoặc notebook `Resume_Screening.ipynb`                                                                                                                                                        |
| `machine-learning/customer-purchase-prediction` | Có Makefile và nhiều docker-compose (kafka, cdc, data lake, dwh, model registry, grafana): `make up-network` rồi `make up-kafka`, `up-cdc`, `up-data-lake`, `up-dwh`, `up-orchestration`, `up-online-store` theo README |
| `machine-learning/product-recommend`            | `python ecommerce_product_recommendation.py` hoặc notebook                                                                                                                                                              |
| `machine-learning/sales-forecast-prediction`    | `python sales_forecasting_with_machine_learning.py` hoặc notebook                                                                                                                                                       |
| `data-analysis/data-crawling`                   | Notebook `main.ipynb`, script `sync.py`, `id.py`                                                                                                                                                                        |
| `data-analysis/data-preprocessing`              | Notebook `main.ipynb`                                                                                                                                                                                                   |
| `data-analysis/visualazation`                   | `docker-compose up --build` (README hướng dẫn deploy Heroku)                                                                                                                                                            |
| `blockchain/loyalty-points`                     | Truffle: `truffle compile && truffle migrate` (cần Ganache)                                                                                                                                                             |
| `blockchain/cryptocurrency-payment`             | Chỉ có `contracts/`, biên dịch bằng Truffle/Hardhat                                                                                                                                                                     |

`Dockerfile` và `docker-compose.yml` ở gốc repo là đồ cũ, không dùng.

---

## 5. RAM: chạy được gì cùng lúc

Máy 16 GB, Docker 12 GB chỉ chạy thoải mái bản rút gọn ở mục 0 (đã tắt bớt service). Bật thêm `apps-python`,
`observability`, `analytics` hay lakehouse thì phải tắt bớt profile khác hoặc tăng RAM Docker, nếu không container sẽ
bị kill (exit 137) và máy rất chậm.
