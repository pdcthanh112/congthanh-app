package com.congthanh.platform.security;

import io.grpc.CallOptions;
import io.grpc.Channel;
import io.grpc.ClientCall;
import io.grpc.ClientInterceptor;
import io.grpc.ForwardingClientCall;
import io.grpc.Metadata;
import io.grpc.MethodDescriptor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.AbstractOAuth2TokenAuthenticationToken;

/**
 * Gắn JWT của người dùng đang gọi (lấy từ SecurityContext của request hiện tại) vào lời gọi gRPC ra service khác,
 * để service đích tự kiểm quyền theo đúng người dùng. Dùng cho lời gọi đồng bộ trong request (checkout → PlaceOrder);
 * không có người dùng trong ngữ cảnh (worker, saga) thì gửi đi không token, dùng {@link ServiceAccountToken} thay thế.
 */
public final class ForwardedBearerToken implements ClientInterceptor {

    static final Metadata.Key<String> AUTHORIZATION = Metadata.Key.of("authorization", Metadata.ASCII_STRING_MARSHALLER);

    @Override
    public <Q, R> ClientCall<Q, R> interceptCall(MethodDescriptor<Q, R> method, CallOptions options, Channel next) {
        String token = currentToken();
        ClientCall<Q, R> call = next.newCall(method, options);
        if (token == null) return call;
        return new ForwardingClientCall.SimpleForwardingClientCall<>(call) {
            @Override
            public void start(Listener<R> listener, Metadata headers) {
                headers.put(AUTHORIZATION, "Bearer " + token);
                super.start(listener, headers);
            }
        };
    }

    private static String currentToken() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth instanceof AbstractOAuth2TokenAuthenticationToken<?> t) return t.getToken().getTokenValue();
        return null;
    }
}
