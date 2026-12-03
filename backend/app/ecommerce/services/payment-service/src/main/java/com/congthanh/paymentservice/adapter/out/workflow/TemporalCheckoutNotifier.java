package com.congthanh.paymentservice.adapter.out.workflow;

import com.congthanh.ecommerce.workflow.checkout.CheckoutContract;
import com.congthanh.ecommerce.workflow.checkout.PaymentCompleted;
import com.congthanh.paymentservice.application.port.out.CheckoutNotifier;
import io.temporal.client.WorkflowClient;
import io.temporal.client.WorkflowNotFoundException;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
class TemporalCheckoutNotifier implements CheckoutNotifier {

    private static final Logger log = LoggerFactory.getLogger(TemporalCheckoutNotifier.class);
    private final WorkflowClient client;

    @Override
    public void paymentCompleted(String orderId, Long paymentId, boolean success, String reason) {
        try {
            client.newUntypedWorkflowStub(CheckoutContract.workflowId(orderId))
                    .signal(CheckoutContract.SIGNAL_PAYMENT_COMPLETED, new PaymentCompleted(String.valueOf(paymentId), success, reason));
        } catch (WorkflowNotFoundException e) {
            log.info("checkout for order {} is no longer running; payment callback recorded only", orderId);
        }
    }
}
