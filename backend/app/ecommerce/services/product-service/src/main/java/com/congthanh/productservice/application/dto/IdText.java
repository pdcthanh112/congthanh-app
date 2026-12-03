package com.congthanh.productservice.application.dto;

import com.congthanh.commonservice.exception.BadRequestException;

public final class IdText {

    private IdText() {
    }

    public static String of(Long id) {
        return id == null ? null : String.valueOf(id);
    }

    public static Long parse(String field, String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            long id = Long.parseLong(value.strip());
            if (id <= 0) {
                throw new BadRequestException(field + " " + value + " is not a valid id");
            }
            return id;
        } catch (NumberFormatException e) {
            throw new BadRequestException(field + " " + value + " is not a valid id");
        }
    }

    public static Long require(String field, String value) {
        Long id = parse(field, value);
        if (id == null) {
            throw new BadRequestException(field + " is required");
        }
        return id;
    }
}
