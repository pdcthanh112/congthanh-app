package com.congthanh.orderservice.adapter.out.grpc;

import com.congthanh.orderservice.application.port.out.Promotions;
import com.congthanh.orderservice.domain.model.Money;
import com.congthanh.platform.security.ServiceAccountToken;
import com.congthanh.promotionservice.grpc.CancelRedemptionRequest;
import com.congthanh.promotionservice.grpc.PromotionServiceGrpc;
import com.congthanh.promotionservice.grpc.QuoteDiscountRequest;
import com.congthanh.promotionservice.grpc.RedeemPromotionRequest;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.retry.annotation.Retry;
import io.grpc.StatusRuntimeException;
import org.springframework.grpc.client.GrpcChannelFactory;
import org.springframework.stereotype.Component;

import java.util.concurrent.TimeUnit;

@Component
class PromotionsGrpcAdapter implements Promotions {

    private final PromotionServiceGrpc.PromotionServiceBlockingStub stub;
    /** Redeem/CancelRedemption bắt buộc JWT và chạy trong activity của saga, không có token khách: dùng token service. */
    private final PromotionServiceGrpc.PromotionServiceBlockingStub serviceStub;

    PromotionsGrpcAdapter(GrpcChannelFactory channels, ServiceAccountToken serviceToken) {
        this.stub = PromotionServiceGrpc.newBlockingStub(channels.createChannel("promotion"));
        this.serviceStub = stub.withInterceptors(serviceToken);
    }

    @Override
    @Retry(name = "promotion")
    @CircuitBreaker(name = "promotion")
    public DiscountQuote quote(String code, String customerId, Money subtotal) {
        try {
            var res = stub.withDeadlineAfter(2, TimeUnit.SECONDS).quoteDiscount(QuoteDiscountRequest.newBuilder()
                    .setCode(code).setCustomerId(customerId).setSubtotal(Protos.toProto(subtotal)).build());
            return new DiscountQuote(res.getValid(), Protos.fromProto(res.getDiscount(), subtotal.currency()), res.getReason());
        } catch (StatusRuntimeException e) {
            throw Protos.translate("promotion-service", e);
        }
    }

    @Override
    public DiscountQuote redeem(String code, String customerId, Long orderId, Money subtotal) {
        try {
            var res = serviceStub.withDeadlineAfter(5, TimeUnit.SECONDS).redeemPromotion(RedeemPromotionRequest.newBuilder()
                    .setCode(code).setCustomerId(customerId).setOrderId(String.valueOf(orderId))
                    .setSubtotal(Protos.toProto(subtotal)).build());
            return new DiscountQuote(res.getRedeemed(), Protos.fromProto(res.getDiscount(), subtotal.currency()), res.getReason());
        } catch (StatusRuntimeException e) {
            throw Protos.translate("promotion-service", e);
        }
    }

    @Override
    public void cancelRedemption(Long orderId, String reason) {
        try {
            serviceStub.withDeadlineAfter(5, TimeUnit.SECONDS).cancelRedemption(CancelRedemptionRequest.newBuilder()
                    .setOrderId(String.valueOf(orderId)).setReason(reason == null ? "" : reason).build());
        } catch (StatusRuntimeException e) {
            throw Protos.translate("promotion-service", e);
        }
    }
}
