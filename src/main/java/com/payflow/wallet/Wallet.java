package com.payflow.wallet;

import com.payflow.organization.Organization;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.util.UUID;

@Entity @Table(name="wallets")
public class Wallet {
    @Id @GeneratedValue(strategy=GenerationType.UUID) private UUID id;
    @OneToOne(optional=false) @JoinColumn(name="organization_id") private Organization organization;
    private String currency = "INR";
    private String status = "ACTIVE";
    @Column(nullable=false, precision=19, scale=2) private BigDecimal availableBalance = BigDecimal.ZERO;
    @Column(nullable=false, precision=19, scale=2) private BigDecimal reservedBalance = BigDecimal.ZERO;
    @Version private long version;

    protected Wallet() {}
    public Wallet(Organization organization, BigDecimal balance) {
        this.organization=organization; this.availableBalance=balance;
    }
    public UUID getId() { return id; }
    public Organization getOrganization() { return organization; }
    public String getCurrency() { return currency; }
    public String getStatus() { return status; }
    public BigDecimal getAvailableBalance() { return availableBalance; }
    public BigDecimal getReservedBalance() { return reservedBalance; }
    public void fund(BigDecimal amount) { availableBalance=availableBalance.add(amount); }
    public boolean reserve(BigDecimal amount) {
        if (amount == null || amount.signum() <= 0 || availableBalance.compareTo(amount) < 0) return false;
        availableBalance=availableBalance.subtract(amount); reservedBalance=reservedBalance.add(amount); return true;
    }
    public void release(BigDecimal amount) {
        reservedBalance=reservedBalance.subtract(amount); availableBalance=availableBalance.add(amount);
    }
}
