package com.payflow.wallet;

import com.payflow.employee.Employee;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "employee_wallets")
public class EmployeeWallet {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @OneToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "employee_id", nullable = false, unique = true)
    private Employee employee;

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal balance = BigDecimal.ZERO;

    @Column(nullable = false, length = 3)
    private String currency = "INR";

    @Version
    private long version;

    protected EmployeeWallet() {}

    public EmployeeWallet(Employee employee) {
        this.employee = employee;
    }

    public UUID getId() { return id; }
    public Employee getEmployee() { return employee; }
    public BigDecimal getBalance() { return balance; }
    public String getCurrency() { return currency; }

    public void credit(BigDecimal amount) {
        if (amount == null || amount.signum() <= 0) {
            throw new IllegalArgumentException("Wallet credit must be greater than zero");
        }
        balance = balance.add(amount);
    }

    public boolean canDebit(BigDecimal amount) {
        return amount != null && amount.signum() >= 0 && balance.compareTo(amount) >= 0;
    }

    public void debit(BigDecimal amount) {
        if (amount == null || amount.signum() <= 0 || !canDebit(amount)) {
            throw new IllegalArgumentException("Wallet debit must be positive and within the available balance");
        }
        balance = balance.subtract(amount);
    }
}
