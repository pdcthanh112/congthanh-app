package com.congthanh.paymentservice.adapter.in.web;

import com.congthanh.paymentservice.application.port.in.SavedPaymentMethods;
import com.congthanh.paymentservice.domain.model.SavedPaymentMethod;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/ecommerce/payment/methods")
@Tag(name = "Saved payment methods")
@RequiredArgsConstructor
class SavedPaymentMethodController {

    private final SavedPaymentMethods methods;

    @Operation(summary = "Saved payment methods of the caller")
    @GetMapping
    List<SavedMethodDto> mine(@AuthenticationPrincipal Jwt jwt) {
        return methods.list(jwt.getSubject()).stream().map(SavedMethodDto::of).toList();
    }

    @Operation(summary = "Start saving a card; confirm it in the browser with the returned client secret")
    @PostMapping("/setup")
    @ResponseStatus(HttpStatus.CREATED)
    SetupDto startSetup(@AuthenticationPrincipal Jwt jwt) {
        return new SetupDto(methods.startSetup(jwt.getSubject()));
    }

    @Operation(summary = "Store the card after the browser confirmed the setup")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    SavedMethodDto confirm(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ConfirmRequest req) {
        return SavedMethodDto.of(methods.confirmSetup(jwt.getSubject(), req.setupId()));
    }

    @PostMapping("/{id}/default")
    SavedMethodDto makeDefault(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return SavedMethodDto.of(methods.makeDefault(jwt.getSubject(), id));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void remove(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        methods.remove(jwt.getSubject(), id);
    }

    record ConfirmRequest(@NotBlank @Size(max = 255) String setupId) {
    }

    record SetupDto(String clientSecret) {
    }

    record SavedMethodDto(String id, String brand, String last4, int expMonth, int expYear, boolean isDefault, String token,
                          Instant createdAt) {
        static SavedMethodDto of(SavedPaymentMethod savedPaymentMethod) {
            return new SavedMethodDto(String.valueOf(savedPaymentMethod.id()), savedPaymentMethod.brand(), savedPaymentMethod.last4(), savedPaymentMethod.expMonth(),
                    savedPaymentMethod.expYear(), savedPaymentMethod.isDefault(), savedPaymentMethod.token(), savedPaymentMethod.createdAt());
        }
    }
}
