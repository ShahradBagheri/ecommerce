package com.notshahrad.ecommerce.controller.admin;

import com.notshahrad.ecommerce.dto.ErrorResponse;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice(basePackageClasses = AdminExceptionHandler.class)
public class AdminExceptionHandler {
    @ExceptionHandler(AdminDelete.Blocked.class)
    public ResponseEntity<ErrorResponse> blockedDelete(AdminDelete.Blocked error) {
        return conflict(error.getMessage());
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponse> dataConflict() {
        return conflict("The change conflicts with existing data. Check for duplicate values or linked records.");
    }

    private ResponseEntity<ErrorResponse> conflict(String message) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(new ErrorResponse(HttpStatus.CONFLICT.value(), message));
    }
}
