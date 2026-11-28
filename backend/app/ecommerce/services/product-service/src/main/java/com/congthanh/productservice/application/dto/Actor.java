package com.congthanh.productservice.application.dto;

public record Actor(String subject, boolean admin) {

    public String ownerOfNewProduct() {
        return admin ? null : subject;
    }
}
