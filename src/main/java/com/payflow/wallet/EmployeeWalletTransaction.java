package com.payflow.wallet;

import com.payflow.payment.PaymentRequest;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "employee_wallet_transactions",
        uniqueConstraints = @UniqueConstraint(name = "uk_employee_wallet_tx_request_type",
                columnNames = {"payment_request_id", "type"}))
public class EmployeeWalletTransaction {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "employee_wallet_id", nullable = false)
    private EmployeeWallet wallet;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "payment_request_id", nullable = false)
    private PaymentRequest paymentRequest;

    @Column(nullable = false, length = 16)
    private String type = "CREDIT";

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false, length = 500)
    private String description;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    protected EmployeeWalletTransaction() {}

    public EmployeeWalletTransaction(EmployeeWallet wallet, PaymentRequest paymentRequest) {
        this(wallet, paymentRequest, "CREDIT", paymentRequest.getAmount(), paymentRequest.getPurpose());
    }

    public EmployeeWalletTransaction(EmployeeWallet wallet, PaymentRequest paymentRequest,
                                     String type, BigDecimal amount, String description) {
        this.wallet = wallet;
        this.paymentRequest = paymentRequest;
        this.type = type;
        this.amount = amount;
        this.description = description;
    }

    public UUID getId() { return id; }
    public EmployeeWallet getWallet() { return wallet; }
    public PaymentRequest getPaymentRequest() { return paymentRequest; }
    public String getType() { return type; }
    public BigDecimal getAmount() { return amount; }
    public String getDescription() { return description; }
    public Instant getCreatedAt() { return createdAt; }
}
