package com.payflow.common;

import com.payflow.employee.Employee;
import com.payflow.employee.EmployeeRepository;
import com.payflow.organization.Organization;
import com.payflow.organization.OrganizationRepository;
import com.payflow.payment.PaymentRequest;
import com.payflow.payment.PaymentRequestRepository;
import com.payflow.wallet.Wallet;
import com.payflow.wallet.WalletRepository;
import java.math.BigDecimal;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

@Component
@Order(1)
public class DataSeeder implements CommandLineRunner {
    private final OrganizationRepository organizations;
    private final EmployeeRepository employees;
    private final WalletRepository wallets;
    private final PaymentRequestRepository requests;

    public DataSeeder(OrganizationRepository organizations, EmployeeRepository employees,
                      WalletRepository wallets, PaymentRequestRepository requests) {
        this.organizations=organizations; this.employees=employees; this.wallets=wallets; this.requests=requests;
    }

    @Override
    public void run(String... args) {
        if (organizations.count() > 0) return;
        Organization acme = organizations.save(new Organization("Acme Corp"));
        acme.setRegistrationNo("ACME-2026-001");
        acme = organizations.save(acme);
        wallets.save(new Wallet(acme, new BigDecimal("1248750.00")));

        Employee arjun = employees.save(new Employee(acme, "Arjun Mehta", "EMP-1042", "Sales"));
        Employee neha = employees.save(new Employee(acme, "Neha Kapoor", "EMP-1089", "Marketing"));
        Employee rohan = employees.save(new Employee(acme, "Rohan Shah", "EMP-1124", "Engineering"));

        requests.save(new PaymentRequest(acme, arjun, new BigDecimal("24500.00"), "Client visit - Bengaluru", "Sales"));
        requests.save(new PaymentRequest(acme, neha, new BigDecimal("68000.00"), "Annual sales conference", "Marketing"));
        requests.save(new PaymentRequest(acme, rohan, new BigDecimal("18750.00"), "Hardware equipment purchase", "Engineering"));
    }
}
