package com.payflow.qr;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class QrCodeService {
    private static final long TOKEN_LIFETIME_SECONDS = 300;
    private static final Pattern PAYFLOW_REQUEST = Pattern.compile(
            "^PAYFLOW:REQUEST:v1:([0-9a-fA-F-]{36}):([0-9]{1,12}):([A-Za-z0-9_-]{43})$");

    private final byte[] signingKey;

    public QrCodeService(@Value("${payflow.qr.signing-secret:}") String configuredSecret) {
        if (configuredSecret == null || configuredSecret.isBlank()) {
            signingKey = createSigningKey();
        } else {
            if (configuredSecret.length() < 32) {
                throw new IllegalStateException("PAYFLOW_QR_SIGNING_SECRET must contain at least 32 characters.");
            }
            try {
                signingKey = java.security.MessageDigest.getInstance("SHA-256")
                        .digest(configuredSecret.getBytes(StandardCharsets.UTF_8));
            } catch (java.security.GeneralSecurityException exception) {
                throw new IllegalStateException("Unable to initialize QR code signing.", exception);
            }
        }
    }

    public IssuedCode issue(UUID requestId) {
        long expiresAt = Instant.now().getEpochSecond() + TOKEN_LIFETIME_SECONDS;
        String signedValue = "v1:" + requestId + ":" + expiresAt;
        String signature = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(sign(signedValue));
        return new IssuedCode("PAYFLOW:REQUEST:" + signedValue + ":" + signature,
                Instant.ofEpochSecond(expiresAt));
    }

    public VerifiedCode verify(String payload) {
        if (payload == null || payload.length() > 256) {
            throw new InvalidQrCodeException();
        }

        Matcher matcher = PAYFLOW_REQUEST.matcher(payload);
        if (!matcher.matches()) {
            throw new InvalidQrCodeException();
        }

        UUID requestId;
        long expiresAt;
        try {
            requestId = UUID.fromString(matcher.group(1));
            expiresAt = Long.parseLong(matcher.group(2));
        } catch (IllegalArgumentException exception) {
            throw new InvalidQrCodeException();
        }

        if (!requestId.toString().equalsIgnoreCase(matcher.group(1))) {
            throw new InvalidQrCodeException();
        }

        String signedValue = "v1:" + requestId + ":" + expiresAt;
        byte[] expectedSignature = sign(signedValue);
        byte[] suppliedSignature;
        try {
            suppliedSignature = Base64.getUrlDecoder().decode(matcher.group(3));
        } catch (IllegalArgumentException exception) {
            throw new InvalidQrCodeException();
        }
        if (!MessageDigest.isEqual(expectedSignature, suppliedSignature)) {
            throw new InvalidQrCodeException();
        }
        if (expiresAt <= Instant.now().getEpochSecond()) {
            throw new ExpiredQrCodeException();
        }

        return new VerifiedCode(requestId, Instant.ofEpochSecond(expiresAt));
    }

    private byte[] sign(String value) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(signingKey, "HmacSHA256"));
            return mac.doFinal(value.getBytes(StandardCharsets.UTF_8));
        } catch (java.security.GeneralSecurityException exception) {
            throw new IllegalStateException("Unable to validate QR code.", exception);
        }
    }

    private static byte[] createSigningKey() {
        byte[] key = new byte[32];
        new SecureRandom().nextBytes(key);
        return key;
    }

    public record IssuedCode(String payload, Instant expiresAt) {}
    public record VerifiedCode(UUID requestId, Instant expiresAt) {}

    public static class InvalidQrCodeException extends RuntimeException {
        public InvalidQrCodeException() {
            super("This QR code is invalid or unsupported.");
        }
    }

    public static class ExpiredQrCodeException extends RuntimeException {
        public ExpiredQrCodeException() {
            super("This QR code has expired. Ask the issuer for a new code.");
        }
    }
}
