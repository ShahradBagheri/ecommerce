package com.notshahrad.ecommerce.exception;

import java.time.LocalDate;

public class DateRangeOverlapException extends RuntimeException {

    public DateRangeOverlapException(LocalDate from, LocalDate to) {
        super("Date range overlaps with an existing entity: " + from + " - " + to);
    }
}
