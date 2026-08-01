package com.notshahrad.ecommerce.exception;

import com.notshahrad.ecommerce.dto.ErrorResponse;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import static org.junit.jupiter.api.Assertions.assertEquals;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void handlesDateRangeOverlapException() {
        DateRangeOverlapException exception = new DateRangeOverlapException(java.time.LocalDate.of(2024, 1, 1), java.time.LocalDate.of(2024, 1, 10));

        ResponseEntity<ErrorResponse> response = handler.handleResourceNotFound(exception);

        assertEquals(HttpStatus.CONFLICT, response.getStatusCode());
        assertEquals("Date range overlaps with an existing entity: 2024-01-01 - 2024-01-10", response.getBody().message());
    }

    @Test
    void handlesIllegalArgumentException() {
        ResponseEntity<ErrorResponse> response = handler.handleBadRequest(new IllegalArgumentException("bad input"));

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertEquals("bad input", response.getBody().message());
    }
}
