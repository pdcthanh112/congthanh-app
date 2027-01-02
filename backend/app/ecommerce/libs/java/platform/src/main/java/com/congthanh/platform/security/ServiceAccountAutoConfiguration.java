package com.congthanh.platform.security;

import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.core.env.Environment;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

import java.net.http.HttpClient;
import java.time.Clock;
import java.time.Duration;

/**
 * Bật {@link ServiceAccountToken} khi service khai {@code platform.service-account.token-uri}, {@code client-id} và
 * {@code client-secret} (secret đọc từ biến môi trường, không có mặc định).
 */
@AutoConfiguration
@ConditionalOnClass(io.grpc.ClientInterceptor.class)
@ConditionalOnProperty(prefix = "platform.service-account", name = {"token-uri", "client-id", "client-secret"})
public class ServiceAccountAutoConfiguration {

    /** Timeout gọi token endpoint của Keycloak. */
    static final Duration TOKEN_TIMEOUT = Duration.ofSeconds(5);

    @Bean
    ServiceAccountToken serviceAccountToken(Environment env) {
        String secret = env.getRequiredProperty("platform.service-account.client-secret");
        if (secret.isBlank()) {
            // Fail-closed: thiếu secret thì dừng khởi động thay vì để saga lỗi xác thực lúc chạy.
            throw new IllegalStateException("platform.service-account.client-secret is required");
        }
        var factory = new JdkClientHttpRequestFactory(HttpClient.newBuilder().connectTimeout(TOKEN_TIMEOUT).build());
        factory.setReadTimeout(TOKEN_TIMEOUT);
        return new ServiceAccountToken(RestClient.builder().requestFactory(factory).build(),
                env.getRequiredProperty("platform.service-account.token-uri"),
                env.getRequiredProperty("platform.service-account.client-id"),
                secret,
                Clock.systemUTC());
    }
}
