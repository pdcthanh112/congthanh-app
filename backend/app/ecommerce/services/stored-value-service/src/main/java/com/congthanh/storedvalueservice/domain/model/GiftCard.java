package com.congthanh.storedvalueservice.domain.model;

import com.congthanh.storedvalueservice.domain.exception.StoredValueException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.Currency;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Objects;

public final class GiftCard {

    public enum Status { ACTIVE, REDEEMED, VOID }

    public static final int MIN_CODE_LENGTH = 12;

    private final String id;
    private final String fingerprint;
    private final String last4;
    private final BigDecimal amount;
    private final String currency;
    private final String reference;
    private final Instant expiresAt;
    private final Instant createdAt;

    private Status status;
    private String redeemedBy;
    private Instant redeemedAt;

    private GiftCard(String id, String fingerprint, String last4, BigDecimal amount, String currency, String reference,
                     Instant expiresAt, Instant createdAt, Status status, String redeemedBy, Instant redeemedAt) {
        this.id = Objects.requireNonNull(id);
        this.fingerprint = Objects.requireNonNull(fingerprint);
        this.last4 = last4;
        this.amount = amount;
        this.currency = currency;
        this.reference = reference;
        this.expiresAt = expiresAt;
        this.createdAt = createdAt;
        this.status = status;
        this.redeemedBy = redeemedBy;
        this.redeemedAt = redeemedAt;
    }

    public static GiftCard issue(String id, String code, BigDecimal amount, String currency, String reference,
                                 Instant expiresAt, Instant now) {
        if (reference == null || reference.isBlank()) {
            throw StoredValueException.invalid("reference is required");
        }
        if (expiresAt != null && !expiresAt.isAfter(now)) {
            throw StoredValueException.invalid("expiresAt must be in the future");
        }
        String normalized = normalize(code);
        String cur = currency(currency);
        return new GiftCard(id, fingerprint(normalized), normalized.substring(normalized.length() - 4), amount(amount, cur),
                cur, reference, expiresAt, now, Status.ACTIVE, null, null);
    }

    public static GiftCard rehydrate(String id, String fingerprint, String last4, BigDecimal amount, String currency,
                                     String reference, Instant expiresAt, Instant createdAt, Status status,
                                     String redeemedBy, Instant redeemedAt) {
        return new GiftCard(id, fingerprint, last4, amount, currency, reference, expiresAt, createdAt, status, redeemedBy,
                redeemedAt);
    }

    /** Dấu vân tay để tra thẻ theo mã khách nhập; không phân biệt hoa thường, bỏ dấu gạch và khoảng trắng. */
    public static String fingerprint(String code) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(normalize(code).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is not available", e);
        }
    }

    /** Đánh dấu đã dùng bởi {@code customerId}. Ném lỗi khi thẻ đã dùng, đã huỷ hoặc hết hạn. */
    public void redeem(String customerId, Instant now) {
        if (customerId == null || customerId.isBlank()) {
            throw StoredValueException.invalid("customerId is required");
        }
        if (status == Status.REDEEMED) {
            throw StoredValueException.conflict("gift card has already been redeemed");
        }
        if (status == Status.VOID) {
            throw StoredValueException.conflict("gift card is void");
        }
        if (expiresAt != null && !now.isBefore(expiresAt)) {
            throw StoredValueException.conflict("gift card expired at " + expiresAt);
        }
        status = Status.REDEEMED;
        redeemedBy = customerId;
        redeemedAt = now;
    }

    private static String normalize(String code) {
        String c = code == null ? "" : code.replaceAll("[\\s-]", "").toUpperCase(Locale.ROOT);
        if (c.length() < MIN_CODE_LENGTH) {
            throw StoredValueException.invalid("gift card code must have at least " + MIN_CODE_LENGTH + " characters");
        }
        return c;
    }

    private static BigDecimal amount(BigDecimal amount, String currency) {
        if (amount == null || amount.signum() <= 0) {
            throw StoredValueException.invalid("amount must be positive");
        }
        int digits = Currency.getInstance(currency).getDefaultFractionDigits();
        if (amount.stripTrailingZeros().scale() > digits) {
            throw StoredValueException.invalid("amount " + amount + " has more decimals than " + currency + " allows");
        }
        return amount.setScale(digits, RoundingMode.UNNECESSARY);
    }

    private static String currency(String c) {
        try {
            return Currency.getInstance(c == null ? "" : c.toUpperCase(Locale.ROOT)).getCurrencyCode();
        } catch (RuntimeException e) {
            throw StoredValueException.invalid("unknown currency " + c);
        }
    }

    public String id() { return id; }
    public String fingerprint() { return fingerprint; }
    public String last4() { return last4; }
    public BigDecimal amount() { return amount; }
    public String currency() { return currency; }
    public String reference() { return reference; }
    public Instant expiresAt() { return expiresAt; }
    public Instant createdAt() { return createdAt; }
    public Status status() { return status; }
    public String redeemedBy() { return redeemedBy; }
    public Instant redeemedAt() { return redeemedAt; }
}
