package com.koberp.projectservice.exception;

public class UnauthorizedTimesheetException extends RuntimeException {
    public UnauthorizedTimesheetException(String message) {
        super(message);
    }
}
