package com.payflow.common;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpMethod;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import com.payflow.user.AppUserRepository;

@Configuration
public class SecurityConfig {
    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http,
                                                    CookieCsrfTokenRepository csrfTokenRepository) throws Exception {
        http
                .cors(Customizer.withDefaults())
                .csrf(csrf -> csrf
                        .csrfTokenRepository(csrfTokenRepository)
                        .csrfTokenRequestHandler(new CsrfTokenRequestAttributeHandler()))
                .authorizeHttpRequests(authorize -> authorize
                        .requestMatchers("/api/auth/csrf", "/api/auth/login", "/api/auth/me").permitAll()
                        .requestMatchers("/api/auth/users/**").hasRole("ADMIN")
                        .requestMatchers("/api/qr/**").hasAnyRole("EMPLOYEE", "MANAGER", "FINANCE")
                        .requestMatchers(HttpMethod.GET, "/api/notifications").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/notifications/read").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/dashboard", "/api/organizations")
                        .hasAnyRole("ADMIN", "FINANCE", "MANAGER")
                        .requestMatchers(HttpMethod.GET, "/api/employees")
                        .hasAnyRole("ADMIN", "FINANCE", "MANAGER")
                        .requestMatchers(HttpMethod.POST, "/api/employees")
                        .hasAnyRole("ADMIN", "FINANCE")
                        .requestMatchers(HttpMethod.GET, "/api/wallet/employee-wallets")
                        .hasAnyRole("ADMIN", "FINANCE", "MANAGER", "EMPLOYEE")
                        .requestMatchers(HttpMethod.GET, "/api/wallet/managed-employee-wallets")
                        .hasRole("MANAGER")
                        .requestMatchers("/api/wallet/**").hasAnyRole("ADMIN", "FINANCE")
                        .requestMatchers(HttpMethod.GET, "/api/requests")
                        .hasAnyRole("ADMIN", "FINANCE", "MANAGER", "EMPLOYEE")
                        .requestMatchers(HttpMethod.POST, "/api/requests")
                        .hasAnyRole("ADMIN", "FINANCE", "MANAGER", "EMPLOYEE")
                        .requestMatchers(HttpMethod.POST, "/api/requests/*/resubmit")
                        .hasAnyRole("ADMIN", "FINANCE", "MANAGER", "EMPLOYEE")
                        .requestMatchers("/api/approvals/**").hasAnyRole("ADMIN", "MANAGER", "FINANCE")
                        .requestMatchers(HttpMethod.GET, "/api/settlements")
                        .hasAnyRole("ADMIN", "FINANCE", "MANAGER")
                        .requestMatchers(HttpMethod.POST, "/api/settlements/*/verify")
                        .hasAnyRole("ADMIN", "FINANCE")
                        .requestMatchers(HttpMethod.GET, "/api/settlements/*/documents/*")
                        .hasAnyRole("ADMIN", "FINANCE", "MANAGER", "EMPLOYEE")
                        .requestMatchers(HttpMethod.POST, "/api/settlements/*/documents")
                        .hasAnyRole("ADMIN", "FINANCE", "MANAGER", "EMPLOYEE")
                        .requestMatchers(HttpMethod.GET, "/api/settlements/mine")
                        .hasAnyRole("EMPLOYEE", "MANAGER", "FINANCE")
                        .requestMatchers(HttpMethod.POST, "/api/settlements/mine")
                        .hasAnyRole("EMPLOYEE", "MANAGER", "FINANCE")
                        .requestMatchers(HttpMethod.POST, "/api/settlements")
                        .hasAnyRole("ADMIN", "FINANCE", "MANAGER")
                        .requestMatchers("/api/auth/logout").authenticated()
                        .requestMatchers("/api/**").denyAll()
                        .requestMatchers("/h2-console/**").permitAll()
                        .anyRequest().authenticated())
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint((request, response, exception) ->
                                response.sendError(HttpStatus.UNAUTHORIZED.value())))
                .headers(headers -> headers.frameOptions(frame -> frame.sameOrigin()))
                .httpBasic(basic -> basic.disable())
                .formLogin(form -> form.disable())
                .logout(logout -> logout.disable());
        return http.build();
    }

    @Bean
    public CookieCsrfTokenRepository csrfTokenRepository() {
        CookieCsrfTokenRepository repository = CookieCsrfTokenRepository.withHttpOnlyFalse();
        repository.setCookiePath("/");
        return repository;
    }

    @Bean
    public UserDetailsService userDetailsService(
            AppUserRepository users) {
        return username -> users.findByUsernameIgnoreCase(username.trim())
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
