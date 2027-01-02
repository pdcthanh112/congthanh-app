package com.congthanh.platform.security;

import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.context.properties.bind.Binder;
import org.springframework.context.annotation.Bean;
import org.springframework.core.env.Environment;
import org.springframework.grpc.server.GlobalServerInterceptor;
import org.springframework.grpc.server.security.AuthenticationProcessInterceptor;
import org.springframework.grpc.server.security.GrpcSecurity;
import org.springframework.security.oauth2.jwt.JwtDecoder;

/**
 * Bảo mật gRPC server của service Java: mặc định mọi RPC bắt buộc JWT hợp lệ (chữ ký, issuer, role Keycloak như REST,
 * {@link KeycloakJwtRoles}). Chỉ những RPC service tự khai trong {@code platform.grpc.public-methods} (tên đầy đủ
 * {@code package.Service/Method}, cho phép {@code *}) mới cho lời gọi không token, ví dụ tra cứu chỉ đọc mà
 * storefront-bff gọi cho khách chưa đăng nhập. Có gửi token ở RPC công khai thì token vẫn được kiểm, sai thì từ chối.
 * Service cần cấu hình khác thì tự khai bean {@link AuthenticationProcessInterceptor}.
 */
@AutoConfiguration(
        afterName = "org.springframework.boot.security.oauth2.server.resource.autoconfigure.OAuth2ResourceServerAutoConfiguration",
        beforeName = "org.springframework.boot.grpc.server.autoconfigure.security.GrpcServerOAuth2ResourceServerAutoConfiguration")
@ConditionalOnClass({GrpcSecurity.class, JwtDecoder.class})
public class GrpcSecurityAutoConfiguration {

    static final String PUBLIC_METHODS = "platform.grpc.public-methods";

    @Bean
    @GlobalServerInterceptor
    @ConditionalOnBean(JwtDecoder.class)
    @ConditionalOnMissingBean(AuthenticationProcessInterceptor.class)
    AuthenticationProcessInterceptor grpcAuthentication(GrpcSecurity grpc, Environment env) throws Exception {
        String[] publicMethods = Binder.get(env).bind(PUBLIC_METHODS, String[].class).orElse(new String[0]);
        return grpc
                .authorizeRequests(r -> {
                    if (publicMethods.length > 0) r.methods(publicMethods).permitAll();
                    r.allRequests().authenticated();
                })
                .oauth2ResourceServer(o -> o.jwt(j -> j.jwtAuthenticationConverter(new KeycloakJwtRoles())))
                .build();
    }
}
