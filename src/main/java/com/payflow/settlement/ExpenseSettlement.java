package com.payflow.settlement;

import com.payflow.payment.PaymentRequest;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity @Table(name="expense_settlements")
public class ExpenseSettlement {
    @Id @GeneratedValue(strategy=GenerationType.UUID) private UUID id;
    @OneToOne(optional=false) @JoinColumn(name="request_id") private PaymentRequest request;
    @Column(nullable=false, precision=19, scale=2) private BigDecimal actualAmount;
    private String status = "SUBMITTED";
    private Instant submittedAt = Instant.now();

    protected ExpenseSettlement() {}
    public ExpenseSettlement(PaymentRequest request, BigDecimal actualAmount) {
        this.request=request; this.actualAmount=actualAmount;
    }
    public UUID getId() { return id; }
    public PaymentRequest getRequest() { return request; }
    public BigDecimal getActualAmount() { return actualAmount; }
    public String getStatus() { return status; }
    public Instant getSubmittedAt() { return submittedAt; }
    public void verify() { status="VERIFIED"; }
}
