package com.congthanh.disputeservice.adapter.in.web;

import com.congthanh.disputeservice.application.port.in.ClaimDesk;
import com.congthanh.disputeservice.domain.model.OrderClaim;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/ecommerce/disputes/claims")
@RequiredArgsConstructor
class ClaimController {

    private final ClaimDesk desk;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    ClaimDto open(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody OpenRequest req) {
        return ClaimDto.of(desk.open(jwt.getSubject(), req.orderId(), req.type(), req.description()));
    }

    @GetMapping("/mine")
    List<ClaimDto> mine(@AuthenticationPrincipal Jwt jwt, @RequestParam(defaultValue = "50") int limit) {
        return desk.mine(jwt.getSubject(), limit).stream().map(ClaimDto::of).toList();
    }

    @GetMapping
    List<ClaimDto> byStatus(@RequestParam(defaultValue = "OPEN") OrderClaim.Status status,
                            @RequestParam(defaultValue = "100") int limit) {
        return desk.byStatus(status, limit).stream().map(ClaimDto::of).toList();
    }

    @PostMapping("/{id}/resolve")
    ClaimDto resolve(@PathVariable String id, @Valid @RequestBody NoteRequest req, @AuthenticationPrincipal Jwt jwt) {
        return ClaimDto.of(desk.resolve(id, req.note(), jwt.getSubject()));
    }

    @PostMapping("/{id}/reject")
    ClaimDto reject(@PathVariable String id, @Valid @RequestBody NoteRequest req, @AuthenticationPrincipal Jwt jwt) {
        return ClaimDto.of(desk.reject(id, req.note(), jwt.getSubject()));
    }

    record OpenRequest(@NotBlank @Size(max = 36) String orderId, @NotNull OrderClaim.Type type,
                       @NotBlank @Size(max = OrderClaim.MAX_DESCRIPTION) String description) {
    }

    record NoteRequest(@NotBlank @Size(max = OrderClaim.MAX_NOTE) String note) {
    }

    record ClaimDto(String id, String orderId, String type, String description, String status, String resolutionNote,
                    Instant createdAt, Instant updatedAt) {
        static ClaimDto of(OrderClaim c) {
            return new ClaimDto(c.id(), c.orderId(), c.type().name(), c.description(), c.status().name(),
                    c.resolutionNote(), c.createdAt(), c.updatedAt());
        }
    }
}
