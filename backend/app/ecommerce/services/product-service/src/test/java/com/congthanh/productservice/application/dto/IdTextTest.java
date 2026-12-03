package com.congthanh.productservice.application.dto;

import com.congthanh.commonservice.exception.BadRequestException;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class IdTextTest {

    @Test
    void roundTripsIdsAboveJavaScriptSafeInteger() {
        long id = 369_334_726_608_713_000L;

        assertThat(IdText.of(id)).isEqualTo("369334726608713000");
        assertThat(IdText.parse("id", "369334726608713000")).isEqualTo(id);
        assertThat(IdText.of(null)).isNull();
    }

    @Test
    void blankIsAbsentButRequireRejectsIt() {
        assertThat(IdText.parse("brandId", " ")).isNull();
        assertThatThrownBy(() -> IdText.require("product", null))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("product is required");
    }

    @Test
    void nonNumericOrNonPositiveIdIsBadRequest() {
        assertThatThrownBy(() -> IdText.parse("product", "abc")).isInstanceOf(BadRequestException.class)
                .hasMessageContaining("product abc");
        assertThatThrownBy(() -> IdText.parse("product", "-5")).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> IdText.parse("product", "99999999999999999999")).isInstanceOf(BadRequestException.class);
    }
}
