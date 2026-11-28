package com.payflow.wallet;

import com.payflow.employee.Employee;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EmployeeWalletRepository extends JpaRepository<EmployeeWallet, UUID> {
    Optional<EmployeeWallet> findByEmployee(Employee employee);
}
