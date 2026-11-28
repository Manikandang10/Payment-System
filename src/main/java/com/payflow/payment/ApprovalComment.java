package com.payflow.payment;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "approval_comments")
public class ApprovalComment {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private java.util.UUID id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "payment_request_id", nullable = false)
    private PaymentRequest paymentRequest;

    @Column(nullable = false, length = 32)
    private String approvalLevel;

    @Column(nullable = false, length = 2000)
    private String comment;

    @Column(nullable = false, length = 100)
    private String approverName;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(nullable = false)
    private boolean rejection;

    protected ApprovalComment() {}

    public ApprovalComment(PaymentRequest paymentRequest, String approvalLevel, String comment,
                           String approverName, boolean rejection) {
        this.paymentRequest = paymentRequest;
        this.approvalLevel = approvalLevel;
        this.comment = comment;
        this.approverName = approverName;
        this.rejection = rejection;
    }

    public String getApprovalLevel() { return approvalLevel; }
    public String getComment() { return comment; }
    public String getApproverName() { return approverName; }
    public Instant getCreatedAt() { return createdAt; }
    public boolean isRejection() { return rejection; }
}
