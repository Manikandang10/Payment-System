package com.payflow.common;

import com.payflow.qr.QrCodeService;
import java.util.NoSuchElementException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class ApiExceptionHandler {
    @ExceptionHandler(NoSuchElementException.class)
    public ResponseEntity<ErrorResponse> notFound(NoSuchElementException exception) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(new ErrorResponse("NOT_FOUND", exception.getMessage()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> invalid(MethodArgumentNotValidException exception) {
        String message=exception.getBindingResult().getFieldErrors().stream()
                .findFirst().map(error -> error.getField()+" "+error.getDefaultMessage())
                .orElse("Invalid request");
        return ResponseEntity.badRequest().body(new ErrorResponse("VALIDATION_ERROR", message));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ErrorResponse> invalidInput(IllegalArgumentException exception) {
        return ResponseEntity.badRequest().body(new ErrorResponse("INVALID_INPUT", exception.getMessage()));
    }

    @ExceptionHandler(QrCodeService.InvalidQrCodeException.class)
    public ResponseEntity<ErrorResponse> invalidQr(QrCodeService.InvalidQrCodeException exception) {
        return ResponseEntity.badRequest().body(new ErrorResponse("INVALID_QR_CODE", exception.getMessage()));
    }

    @ExceptionHandler(QrCodeService.ExpiredQrCodeException.class)
    public ResponseEntity<ErrorResponse> expiredQr(QrCodeService.ExpiredQrCodeException exception) {
        return ResponseEntity.status(HttpStatus.GONE)
                .body(new ErrorResponse("EXPIRED_QR_CODE", exception.getMessage()));
    }

    public record ErrorResponse(String code, String message) {}
}
