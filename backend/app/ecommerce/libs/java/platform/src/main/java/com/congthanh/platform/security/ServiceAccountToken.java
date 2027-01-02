package com.congthanh.platform.security;

import io.grpc.CallOptions;
import io.grpc.Channel;
import io.grpc.ClientCall;
import io.grpc.ClientInterceptor;
import io.grpc.ForwardingClientCall;
import io.grpc.Metadata;
import io.grpc.MethodDescriptor;
import org.springframework.http.MediaType;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.RestClient;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;

/**
 * Token của chính service (Keycloak client credentials) cho lời gọi gRPC không nằm trong request của người dùng, như
 * activity của saga chạy lại hay bù trừ sau khi token người dùng đã hết hạn. Token được cache và xin lại trước khi
 * hết hạn {@link #REFRESH_MARGIN}. Lỗi xin token ném ra để activity retry theo chính sách của nó.
 */
public final class ServiceAccountToken implements ClientInterceptor {

    /** Xin token mới sớm hơn hạn để không gửi token sắp hết hạn giữa chừng lời gọi. */
    static final Duration REFRESH_MARGIN = Duration.ofSeconds(30);

    private final RestClient http;
    private final String tokenUri;
    private final String clientId;
    private final String clientSecret;
    private final Clock clock;
    private String token;
    private Instant expiresAt = Instant.EPOCH;

    public ServiceAccountToken(RestClient http, String tokenUri, String clientId, String clientSecret, Clock clock) {
        this.http = http;
        this.tokenUri = tokenUri;
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.clock = clock;
    }

    /** Access token còn hạn; xin mới qua client credentials khi chưa có hoặc sắp hết hạn. */
    public synchronized String token() {
        if (token != null && clock.instant().isBefore(expiresAt.minus(REFRESH_MARGIN))) return token;
        var form = new LinkedMultiValueMap<String, String>();
        form.add("grant_type", "client_credentials");
        form.add("client_id", clientId);
        form.add("client_secret", clientSecret);
        Map<?, ?> res = http.post().uri(tokenUri).contentType(MediaType.APPLICATION_FORM_URLENCODED).body(form)
                .retrieve().body(Map.class);
        if (res == null || !(res.get("access_token") instanceof String value)) {
            throw new IllegalStateException("token endpoint returned no access_token for client " + clientId);
        }
        long expiresIn = res.get("expires_in") instanceof Number n ? n.longValue() : 60;
        token = value;
        expiresAt = clock.instant().plusSeconds(expiresIn);
        return token;
    }

    @Override
    public <Q, R> ClientCall<Q, R> interceptCall(MethodDescriptor<Q, R> method, CallOptions options, Channel next) {
        String value = token();
        return new ForwardingClientCall.SimpleForwardingClientCall<>(next.newCall(method, options)) {
            @Override
            public void start(Listener<R> listener, Metadata headers) {
                headers.put(ForwardedBearerToken.AUTHORIZATION, "Bearer " + value);
                super.start(listener, headers);
            }
        };
    }
}
