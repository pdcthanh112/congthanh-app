package com.congthanh.paymentservice.adapter.out.provider;

import com.congthanh.paymentservice.application.port.out.SavedMethodGateway;
import com.congthanh.paymentservice.domain.exception.PaymentException;
import com.stripe.exception.StripeException;
import com.stripe.model.Customer;
import com.stripe.model.PaymentMethod;
import com.stripe.model.SetupIntent;
import com.stripe.net.RequestOptions;
import com.stripe.param.CustomerCreateParams;
import com.stripe.param.PaymentMethodDetachParams;
import com.stripe.param.SetupIntentCreateParams;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
class StripeSavedMethodGateway implements SavedMethodGateway {

    private final String apiKey;

    StripeSavedMethodGateway(@Value("${payment.stripe.api-key:}") String apiKey) {
        this.apiKey = apiKey;
    }

    @Override
    public String provider() {
        return "stripe";
    }

    @Override
    public String createCustomer(String customerId) {
        try {
            var params = CustomerCreateParams.builder().putMetadata("customer_id", customerId).build();
            return Customer.create(params, options("customer-" + customerId)).getId();
        } catch (StripeException e) {
            throw PaymentException.unavailable("stripe customer: " + e.getMessage());
        }
    }

    @Override
    public String startSetup(String providerCustomerRef) {
        try {
            var params = SetupIntentCreateParams.builder()
                    .setCustomer(providerCustomerRef)
                    .setUsage(SetupIntentCreateParams.Usage.OFF_SESSION)
                    // Chỉ phương thức không cần redirect (thẻ, ví) để lưu được ngay trên trang.
                    .setAutomaticPaymentMethods(SetupIntentCreateParams.AutomaticPaymentMethods.builder()
                            .setEnabled(true)
                            .setAllowRedirects(SetupIntentCreateParams.AutomaticPaymentMethods.AllowRedirects.NEVER)
                            .build())
                    .build();
            return SetupIntent.create(params, options(null)).getClientSecret();
        } catch (StripeException e) {
            throw PaymentException.unavailable("stripe setup intent: " + e.getMessage());
        }
    }

    @Override
    public SetupResult setupResult(String setupId) {
        try {
            SetupIntent si = SetupIntent.retrieve(setupId, options(null));
            boolean succeeded = "succeeded".equals(si.getStatus()) && si.getPaymentMethod() != null;
            if (!succeeded) {
                return new SetupResult(false, si.getCustomer(), si.getPaymentMethod(), null, null, 0, 0);
            }
            PaymentMethod pm = PaymentMethod.retrieve(si.getPaymentMethod(), options(null));
            var card = pm.getCard();
            return new SetupResult(true, si.getCustomer(), pm.getId(), card == null ? null : card.getBrand(),
                    card == null ? null : card.getLast4(), card == null ? 0 : card.getExpMonth().intValue(),
                    card == null ? 0 : card.getExpYear().intValue());
        } catch (StripeException e) {
            if (e.getStatusCode() != null && e.getStatusCode() == 404) {
                throw PaymentException.notFound("payment method setup " + setupId);
            }
            throw PaymentException.unavailable("stripe setup intent: " + e.getMessage());
        }
    }

    @Override
    public void detach(String providerMethodRef) {
        try {
            PaymentMethod.retrieve(providerMethodRef, options(null))
                    .detach(PaymentMethodDetachParams.builder().build(), options(null));
        } catch (StripeException e) {
            throw PaymentException.unavailable("stripe detach: " + e.getMessage());
        }
    }

    private RequestOptions options(String idempotencyKey) {
        if (apiKey == null || apiKey.isBlank()) {
            throw PaymentException.unavailable("saving payment methods needs Stripe to be configured");
        }
        var b = RequestOptions.builder().setApiKey(apiKey);
        if (idempotencyKey != null) {
            b.setIdempotencyKey(idempotencyKey);
        }
        return b.build();
    }
}
