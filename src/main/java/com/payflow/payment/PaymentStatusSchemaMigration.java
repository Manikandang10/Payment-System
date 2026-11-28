package com.payflow.payment;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
@Order(0)
public class PaymentStatusSchemaMigration implements ApplicationRunner {
    private final JdbcTemplate jdbcTemplate;

    public PaymentStatusSchemaMigration(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(ApplicationArguments args) {
        String dataType = jdbcTemplate.queryForObject(
                "SELECT DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS "
                        + "WHERE UPPER(TABLE_NAME) = 'PAYMENT_REQUESTS' "
                        + "AND UPPER(COLUMN_NAME) = 'STATUS' "
                        + "AND TABLE_SCHEMA = CURRENT_SCHEMA()",
                String.class);
        if ("ENUM".equalsIgnoreCase(dataType)) {
            jdbcTemplate.execute("ALTER TABLE payment_requests ALTER COLUMN status VARCHAR(32)");
        }
    }
}
