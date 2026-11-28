package com.payflow.notification;

import com.payflow.payment.PaymentRequest;
import com.payflow.user.AppUser;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "user_notifications")
public class Notification {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "recipient_id", nullable = false)
    private AppUser recipient;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "payment_request_id", nullable = false)
    private PaymentRequest paymentRequest;

    @Column(nullable = false, length = 120)
    private String title;

    @Column(nullable = false, length = 32)
    private String status;

    @Column(nullable = false, length = 24)
    private String approvalLevel;

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false, length = 160)
    private String employeeName;

    @Column(nullable = false, length = 500)
    private String purpose;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    private Instant readAt;

    protected Notification() {}

    public Notification(AppUser recipient, PaymentRequest request, String title,
                        String status, String approvalLevel) {
        this.recipient = recipient;
        this.paymentRequest = request;
        this.title = title;
        this.status = status;
        this.approvalLevel = approvalLevel;
        this.amount = request.getAmount();
        this.employeeName = request.getEmployee().getName();
        this.purpose = request.getPurpose();
    }

    public UUID getId() { return id; }
    public AppUser getRecipient() { return recipient; }
    public PaymentRequest getPaymentRequest() { return paymentRequest; }
    public String getTitle() { return title; }
    public String getStatus() { return status; }
    public String getApprovalLevel() { return approvalLevel; }
    public BigDecimal getAmount() { return amount; }
    public String getEmployeeName() { return employeeName; }
    public String getPurpose() { return purpose; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getReadAt() { return readAt; }

    public void markRead(Instant readAt) {
        if (this.readAt == null) {
            this.readAt = readAt;
        }
    }
}
