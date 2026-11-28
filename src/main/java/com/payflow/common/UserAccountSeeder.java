package com.payflow.common;

import com.payflow.employee.Employee;
import com.payflow.employee.EmployeeRepository;
import com.payflow.user.AppUser;
import com.payflow.user.AppUserRepository;
import com.payflow.user.UserRole;
import java.util.Locale;
import java.util.NoSuchElementException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@Order(2)
public class UserAccountSeeder implements CommandLineRunner {
    private final AppUserRepository users;
    private final EmployeeRepository employees;
    private final PasswordEncoder passwordEncoder;
    private final String username;
    private final String password;
    private final String displayName;
    private final String financeUsername;
    private final String financePassword;
    private final String managerUsername;
    private final String managerPassword;
    private final String employeeUsername;
    private final String employeePassword;

    public UserAccountSeeder(AppUserRepository users, EmployeeRepository employees, PasswordEncoder passwordEncoder,
                             @Value("${payflow.auth.username}") String username,
                             @Value("${payflow.auth.password}") String password,
                             @Value("${payflow.auth.display-name}") String displayName,
                             @Value("${payflow.demo.finance.username}") String financeUsername,
                             @Value("${payflow.demo.finance.password}") String financePassword,
                             @Value("${payflow.demo.manager.username}") String managerUsername,
                             @Value("${payflow.demo.manager.password}") String managerPassword,
                             @Value("${payflow.demo.employee.username}") String employeeUsername,
                             @Value("${payflow.demo.employee.password}") String employeePassword) {
        this.users = users;
        this.employees = employees;
        this.passwordEncoder = passwordEncoder;
        this.username = username;
        this.password = password;
        this.displayName = displayName;
        this.financeUsername = financeUsername;
        this.financePassword = financePassword;
        this.managerUsername = managerUsername;
        this.managerPassword = managerPassword;
        this.employeeUsername = employeeUsername;
        this.employeePassword = employeePassword;
    }

    @Override
    public void run(String... args) {
        seed(username, displayName, password, UserRole.ADMIN, null);
        Employee financeEmployee = employees.findAll().stream()
                .filter(candidate -> "EMP-1089".equals(candidate.getEmployeeCode()))
                .findFirst()
                .orElseThrow(() -> new NoSuchElementException("Demo employee EMP-1089 not found"));
        Employee managerEmployee = employees.findAll().stream()
                .filter(candidate -> "EMP-1124".equals(candidate.getEmployeeCode()))
                .findFirst()
                .orElseThrow(() -> new NoSuchElementException("Demo employee EMP-1124 not found"));
        seed(financeUsername, "Finley Finance", financePassword, UserRole.FINANCE, financeEmployee);
        seed(managerUsername, "Morgan Manager", managerPassword, UserRole.MANAGER, managerEmployee);
        Employee employee = employees.findAll().stream()
                .filter(candidate -> "EMP-1042".equals(candidate.getEmployeeCode()))
                .findFirst()
                .orElseThrow(() -> new NoSuchElementException("Demo employee EMP-1042 not found"));
        seed(employeeUsername, "Arjun Mehta", employeePassword, UserRole.EMPLOYEE, employee);
    }

    private void seed(String username, String displayName, String password, UserRole role, Employee employee) {
        String normalizedUsername = username.trim().toLowerCase(Locale.ROOT);
        AppUser account = users.findByUsernameIgnoreCase(normalizedUsername)
                .orElseGet(() -> new AppUser(normalizedUsername, displayName.trim(),
                        passwordEncoder.encode(password), role, employee));
        if (employee != null && account.getEmployee() == null) {
            account.linkEmployee(employee);
        }
        users.save(account);
    }
}
