package com.payflow.payment;

import com.payflow.employee.Employee;
import com.payflow.organization.Organization;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity @Table(name="payment_requests")
public class PaymentRequest {
    @Id @GeneratedValue(strategy=GenerationType.UUID) private UUID id;
    @ManyToOne(optional=false) private Organization organization;
    @ManyToOne(optional=false) private Employee employee;
    @Column(nullable=false, precision=19, scale=2) private BigDecimal amount;
    @Column(nullable=false) private String purpose;
    private String department;
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable=false, length=32)
    private PaymentStatus status = PaymentStatus.SUBMITTED;
    private String approvalStage = "MANAGER";
    private Instant submittedAt = Instant.now();

    protected PaymentRequest() {}
    public PaymentRequest(Organization organization, Employee employee, BigDecimal amount, String purpose, String department) {
        this.organization=organization; this.employee=employee; this.amount=amount; this.purpose=purpose; this.department=department;
    }
    public UUID getId() { return id; }
    public Organization getOrganization() { return organization; }
    public Employee getEmployee() { return employee; }
    public BigDecimal getAmount() { return amount; }
    public String getPurpose() { return purpose; }
    public String getDepartment() { return department; }
    public PaymentStatus getStatus() { return status; }
    public String getApprovalStage() { return approvalStage; }
    public Instant getSubmittedAt() { return submittedAt; }
    public String getApprovalStatus() {
        return switch (status) {
            case SUBMITTED -> "WAITING_FOR_APPROVAL";
            case APPROVED -> "APPROVED";
            case REJECTED -> "REJECTED";
            case RETURNED_TO_EMPLOYEE -> "RETURNED_TO_EMPLOYEE";
            default -> status.name();
        };
    }

    public void advanceToFinanceApproval() { approvalStage="FINANCE"; }
    public void approve() { status=PaymentStatus.APPROVED; approvalStage="COMPLETED"; }
    public void returnToEmployee() {
        status=PaymentStatus.RETURNED_TO_EMPLOYEE;
    }
    public void resubmitToFirstApprover() {
        status=PaymentStatus.SUBMITTED;
        approvalStage="MANAGER";
    }
}
