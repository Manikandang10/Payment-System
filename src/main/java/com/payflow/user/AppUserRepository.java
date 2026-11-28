package com.payflow.user;

import com.payflow.employee.Employee;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AppUserRepository extends JpaRepository<AppUser, Long> {
    Optional<AppUser> findByUsernameIgnoreCase(String username);
    List<AppUser> findByRole(UserRole role);
    List<AppUser> findByEmployee(Employee employee);
}
