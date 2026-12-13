# syntax=docker/dockerfile:1
# Image chung cho mọi service Java (Spring Boot, Gradle multi-project). Build context: backend/app/ecommerce
#   docker build -f services/java.Dockerfile --build-arg SERVICE=checkout-service -t congthanhapp/checkout-service .
# CI dùng Jib (./gradlew :services:<svc>:jib) nên không cần Dockerfile.
ARG JAVA_VERSION=25

FROM eclipse-temurin:${JAVA_VERSION}-jdk AS build
ARG SERVICE
WORKDIR /workspace
COPY gradlew settings.gradle.kts build.gradle.kts gradle.properties ./
COPY gradle ./gradle
COPY build-logic ./build-logic
COPY api ./api
COPY libs/java ./libs/java
# settings.gradle.kts include mọi service Java, Gradle cần thư mục và build script của từng cái để cấu hình;
# chỉ service đang build mới cần mã nguồn, nên đổi code service khác không làm mất cache lớp này.
COPY --parents services/*/build.gradle.kts ./
COPY services/${SERVICE} ./services/${SERVICE}
RUN --mount=type=cache,target=/root/.gradle,sharing=locked ./gradlew :services:${SERVICE}:bootJar --no-daemon -x test \
    && cp services/${SERVICE}/build/libs/${SERVICE}.jar /workspace/app.jar

FROM eclipse-temurin:${JAVA_VERSION}-jre
RUN useradd --system --uid 65532 app
USER app
WORKDIR /app
COPY --from=build /workspace/app.jar app.jar
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "/app/app.jar"]
