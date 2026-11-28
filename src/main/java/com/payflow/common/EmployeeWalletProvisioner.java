package com.payflow.common;

import com.payflow.employee.Employee;
import com.payflow.employee.EmployeeRepository;
import com.payflow.organization.Organization;
import com.payflow.organization.OrganizationRepository;
import com.payflow.payment.PaymentRequest;
import com.payflow.payment.PaymentRequestRepository;
import com.payflow.payment.PaymentStatus;
import com.payflow.wallet.EmployeeWallet;
import com.payflow.wallet.EmployeeWalletRepository;
import com.payflow.wallet.EmployeeWalletTransaction;
import com.payflow.wallet.EmployeeWalletTransactionRepository;
import jakarta.transaction.Transactional;
import java.util.HashMap;
import java.util.Map;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

@Component
@Order(2)
public class EmployeeWalletProvisioner implements CommandLineRunner {
    private final OrganizationRepository organizations;
    private final EmployeeRepository employees;
    private final PaymentRequestRepository requests;
    private final EmployeeWalletRepository wallets;
    private final EmployeeWalletTransactionRepository transactions;

    public EmployeeWalletProvisioner(OrganizationRepository organizations, EmployeeRepository employees,
                                     PaymentRequestRepository requests, EmployeeWalletRepository wallets,
                                     EmployeeWalletTransactionRepository transactions) {
        this.organizations = organizations;
        this.employees = employees;
        this.requests = requests;
        this.wallets = wallets;
        this.transactions = transactions;
    }

    @Override
    @Transactional
    public void run(String... args) {
        Map<Employee, EmployeeWallet> employeeWallets = new HashMap<>();
        for (Employee employee : employees.findAll()) {
            employeeWallets.put(employee, wallets.findByEmployee(employee)
                    .orElseGet(() -> wallets.save(new EmployeeWallet(employee))));
        }

        Organization organization = organizations.findAll().stream().findFirst().orElse(null);
        if (organization == null) return;
        for (PaymentRequest request : requests.findByOrganizationOrderBySubmittedAtDesc(organization)) {
            if (request.getStatus() != PaymentStatus.APPROVED
                    || transactions.findByPaymentRequest_IdAndType(request.getId(), "CREDIT").isPresent()) {
                continue;
            }
            EmployeeWallet wallet = employeeWallets.computeIfAbsent(request.getEmployee(),
                    employee -> wallets.findByEmployee(employee)
                            .orElseGet(() -> wallets.save(new EmployeeWallet(employee))));
            wallet.credit(request.getAmount());
            wallets.save(wallet);
            transactions.save(new EmployeeWalletTransaction(wallet, request));
        }
    }
}
