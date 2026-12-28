package com.payflow.api;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;
import com.payflow.employee.Employee;
import com.payflow.employee.EmployeeRepository;
import com.payflow.user.AppUser;
import com.payflow.user.AppUserRepository;
import com.payflow.user.UserRole;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.NoSuchElementException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PathVariable;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContextRepository = new HttpSessionSecurityContextRepository();
    private final AppUserRepository users;
    private final EmployeeRepository employees;
    private final PasswordEncoder passwordEncoder;

    public AuthController(AuthenticationManager authenticationManager,
                          AppUserRepository users,
                          EmployeeRepository employees,
                          PasswordEncoder passwordEncoder) {
        this.authenticationManager = authenticationManager;
        this.users = users;
        this.employees = employees;
        this.passwordEncoder = passwordEncoder;
    }

    @GetMapping("/csrf")
    public Map<String, String> csrf(CsrfToken csrfToken) {
        return Map.of("token", csrfToken.getToken());
    }

    @GetMapping("/me")
    public Map<String, Object> currentUser(Authentication authentication) {
        Map<String, Object> response = new LinkedHashMap<>();
        boolean authenticated = authentication != null
                && authentication.isAuthenticated()
                && !"anonymousUser".equals(authentication.getPrincipal());
        response.put("authenticated", authenticated);
        if (authenticated) {
            response.putAll(userDetails(authentication));
        }
        return response;
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody @Valid LoginRequest input,
                                                      HttpServletRequest request,
                                                      HttpServletResponse response) {
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(input.username().trim(), input.password()));
            request.getSession(true);
            request.changeSessionId();
            SecurityContext context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(authentication);
            SecurityContextHolder.setContext(context);
            securityContextRepository.saveContext(context, request, response);
            Map<String, Object> result = new LinkedHashMap<>();
            result.put("authenticated", true);
            result.putAll(userDetails(authentication));
            return ResponseEntity.ok(result);
        } catch (BadCredentialsException exception) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "The email or password is incorrect."));
        }
    }

    @GetMapping("/users")
    public List<Map<String, Object>> listUsers() {
        return users.findAll().stream().map(this::userMap).toList();
    }

    @PostMapping("/users")
    public ResponseEntity<Map<String, Object>> createUser(@RequestBody @Valid CreateUserRequest input) {
        String username = input.username().trim().toLowerCase(Locale.ROOT);
        if (users.findByUsernameIgnoreCase(username).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "An account with this email already exists."));
        }
        Employee employee = null;
        if (input.role() != UserRole.ADMIN) {
            if (input.employeeId() == null) {
                return ResponseEntity.badRequest().body(Map.of(
                        "message", "Select an employee record to link to this account."));
            }
            employee = employees.findById(input.employeeId())
                    .orElseThrow(() -> new NoSuchElementException("Employee not found"));
        } else if (input.employeeId() != null) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Administrator accounts cannot be linked to an employee."));
        }
        try {
            AppUser user = users.saveAndFlush(new AppUser(username, input.displayName().trim(),
                    passwordEncoder.encode(input.password()), input.role(), employee));
            return ResponseEntity.status(HttpStatus.CREATED).body(userMap(user));
        } catch (DataIntegrityViolationException exception) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "An account with this email already exists."));
        }
    }

    @PostMapping("/logout")
    public Map<String, Boolean> logout(HttpServletRequest request) {
        SecurityContextHolder.clearContext();
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        return Map.of("loggedOut", true);
    }

    @PutMapping("/users/{id}")
    public ResponseEntity<Map<String, Object>> updateUser(@PathVariable Long id,
                                                          @RequestBody @Valid UpdateUserRequest input) {
        AppUser user = users.findById(id)
                .orElseThrow(() -> new NoSuchElementException("User not found"));
        if (!user.getUsername().equals(input.username().trim())) {
            String username = input.username().trim().toLowerCase(Locale.ROOT);
            if (users.findByUsernameIgnoreCase(username).isPresent()) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(Map.of("message", "An account with this email already exists."));
            }
            user.setUsername(username);
        }
        user.setDisplayName(input.displayName().trim());
        if (input.password() != null && !input.password().isBlank()) {
            user.setPassword(passwordEncoder.encode(input.password()));
        }
        user.setRole(input.role());
        if (input.role() == UserRole.ADMIN) {
            user.setEmployee(null);
        } else if (input.employeeId() == null) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Select an employee record to link to this account."));
        } else {
            Employee employee = employees.findById(input.employeeId())
                    .orElseThrow(() -> new NoSuchElementException("Employee not found"));
            user.setEmployee(employee);
        }
        users.save(user);
        return ResponseEntity.ok(userMap(user));
    }

    private Map<String, Object> userDetails(Authentication authentication) {
        if (authentication.getPrincipal() instanceof AppUser user) {
            Map<String, Object> result = new LinkedHashMap<>();
            result.put("username", user.getUsername());
            result.put("displayName", user.getDisplayName());
            result.put("role", user.getRole().name());
            result.put("employeeId", user.getEmployee() == null ? null : user.getEmployee().getId());
            result.put("employeeDepartment", user.getEmployee() == null ? null : user.getEmployee().getDepartment());
            return result;
        }
        return Map.of("username", authentication.getName(), "displayName", authentication.getName(),
                "role", "EMPLOYEE");
    }

    private Map<String, Object> userMap(AppUser user) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", user.getId());
        result.put("username", user.getUsername());
        result.put("displayName", user.getDisplayName());
        result.put("role", user.getRole().name());
        result.put("employeeId", user.getEmployee() == null ? null : user.getEmployee().getId());
        result.put("employeeName", user.getEmployee() == null ? null : user.getEmployee().getName());
        result.put("createdAt", user.getCreatedAt());
        return result;
    }

    public record LoginRequest(@NotBlank String username, @NotBlank String password) {}

    public record CreateUserRequest(@NotBlank @Email String username,
                                    @NotBlank @Size(max = 100) String displayName,
                                    @NotBlank @Size(min = 10, max = 72) String password,
                                    @jakarta.validation.constraints.NotNull UserRole role,
                                    java.util.UUID employeeId) {}

    public record UpdateUserRequest(@NotBlank @Email String username,
                                    @NotBlank @Size(max = 100) String displayName,
                                    @Size(min = 10, max = 72) String password,
                                    @jakarta.validation.constraints.NotNull UserRole role,
                                    java.util.UUID employeeId) {}
}
