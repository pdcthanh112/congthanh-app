package com.congthanh.disputeservice.domain.model;

import com.congthanh.disputeservice.domain.exception.DisputeException;

import java.time.Instant;
import java.util.Objects;

public final class OrderClaim {

    public static final int MIN_DESCRIPTION = 10;
    public static final int MAX_DESCRIPTION = 2000;
    public static final int MAX_NOTE = 2000;

    public enum Type { NOT_RECEIVED, DAMAGED, WRONG_ITEM, NOT_AS_DESCRIBED, OTHER }

    public enum Status {
        OPEN, RESOLVED, REJECTED;

        public boolean closed() {
            return this != OPEN;
        }
    }

    private final String id;
    private final String orderId;
    private final String customerId;
    private final Type type;
    private final String description;
    private Status status;
    private String resolutionNote;
    private String resolvedBy;
    private final Instant createdAt;
    private Instant updatedAt;

    private OrderClaim(String id, String orderId, String customerId, Type type, String description, Status status,
                       String resolutionNote, String resolvedBy, Instant createdAt, Instant updatedAt) {
        this.id = id;
        this.orderId = orderId;
        this.customerId = customerId;
        this.type = type;
        this.description = description;
        this.status = status;
        this.resolutionNote = resolutionNote;
        this.resolvedBy = resolvedBy;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public static OrderClaim open(String id, String orderId, String customerId, Type type, String description, Instant now) {
        if (type == null) {
            throw DisputeException.invalid("claim type is required");
        }
        String text = description == null ? "" : description.strip();
        if (text.length() < MIN_DESCRIPTION) {
            throw DisputeException.invalid("claim description must have at least " + MIN_DESCRIPTION + " characters");
        }
        if (text.length() > MAX_DESCRIPTION) {
            throw DisputeException.invalid("claim description must have at most " + MAX_DESCRIPTION + " characters");
        }
        return new OrderClaim(Objects.requireNonNull(id), Objects.requireNonNull(orderId), Objects.requireNonNull(customerId),
                type, text, Status.OPEN, null, null, now, now);
    }

    public static OrderClaim rehydrate(String id, String orderId, String customerId, Type type, String description,
                                       Status status, String resolutionNote, String resolvedBy, Instant createdAt,
                                       Instant updatedAt) {
        return new OrderClaim(id, orderId, customerId, type, description, status, resolutionNote, resolvedBy, createdAt,
                updatedAt);
    }

    public void close(boolean resolved, String note, String by, Instant now) {
        if (status.closed()) {
            throw DisputeException.conflict("claim " + id + " is already " + status);
        }
        String text = note == null ? "" : note.strip();
        if (text.isEmpty()) {
            throw DisputeException.invalid("resolution note is required");
        }
        if (text.length() > MAX_NOTE) {
            throw DisputeException.invalid("resolution note must have at most " + MAX_NOTE + " characters");
        }
        this.status = resolved ? Status.RESOLVED : Status.REJECTED;
        this.resolutionNote = text;
        this.resolvedBy = by;
        this.updatedAt = now;
    }

    public String id() { return id; }
    public String orderId() { return orderId; }
    public String customerId() { return customerId; }
    public Type type() { return type; }
    public String description() { return description; }
    public Status status() { return status; }
    public String resolutionNote() { return resolutionNote; }
    public String resolvedBy() { return resolvedBy; }
    public Instant createdAt() { return createdAt; }
    public Instant updatedAt() { return updatedAt; }
}
