package com.payflow.wallet;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
@Order(1)
public class EmployeeWalletTransactionSchemaMigration implements ApplicationRunner {
    private final JdbcTemplate jdbcTemplate;

    public EmployeeWalletTransactionSchemaMigration(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(ApplicationArguments args) {
        Integer legacyConstraintCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS "
                        + "WHERE UPPER(TABLE_NAME) = 'EMPLOYEE_WALLET_TRANSACTIONS' "
                        + "AND UPPER(CONSTRAINT_NAME) = 'UK_EMPLOYEE_WALLET_TX_REQUEST' "
                        + "AND TABLE_SCHEMA = CURRENT_SCHEMA()",
                Integer.class);
        if (legacyConstraintCount != null && legacyConstraintCount > 0) {
            jdbcTemplate.execute("ALTER TABLE employee_wallet_transactions "
                    + "DROP CONSTRAINT uk_employee_wallet_tx_request");
        }

        java.util.List<String> legacyIndexes = jdbcTemplate.query(
                "SELECT INDEX_NAME FROM INFORMATION_SCHEMA.INDEX_COLUMNS "
                        + "WHERE UPPER(TABLE_NAME) = 'EMPLOYEE_WALLET_TRANSACTIONS' "
                        + "AND TABLE_SCHEMA = CURRENT_SCHEMA() AND IS_UNIQUE = TRUE "
                        + "GROUP BY INDEX_NAME "
                        + "HAVING COUNT(*) = 1 AND MAX(UPPER(COLUMN_NAME)) = 'PAYMENT_REQUEST_ID'",
                (resultSet, rowNumber) -> resultSet.getString("INDEX_NAME"));
        if (legacyIndexes.isEmpty()) return;

        jdbcTemplate.query(
                "SELECT tc.CONSTRAINT_NAME FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc "
                        + "JOIN INFORMATION_SCHEMA.KEY_COLUMN_USAGE kcu "
                        + "ON tc.CONSTRAINT_CATALOG = kcu.CONSTRAINT_CATALOG "
                        + "AND tc.CONSTRAINT_SCHEMA = kcu.CONSTRAINT_SCHEMA "
                        + "AND tc.CONSTRAINT_NAME = kcu.CONSTRAINT_NAME "
                        + "WHERE UPPER(tc.TABLE_NAME) = 'EMPLOYEE_WALLET_TRANSACTIONS' "
                        + "AND tc.TABLE_SCHEMA = CURRENT_SCHEMA() AND tc.CONSTRAINT_TYPE = 'FOREIGN KEY' "
                        + "AND UPPER(kcu.COLUMN_NAME) = 'PAYMENT_REQUEST_ID'",
                (resultSet, rowNumber) -> resultSet.getString("CONSTRAINT_NAME"))
                .forEach(constraintName -> {
                    if (!constraintName.matches("[A-Z0-9_]+")) {
                        throw new IllegalStateException("Unexpected wallet transaction constraint name");
                    }
                    jdbcTemplate.execute("ALTER TABLE employee_wallet_transactions DROP CONSTRAINT \""
                            + constraintName + "\"");
                });

        legacyIndexes.forEach(indexName -> {
            if (!indexName.matches("[A-Z0-9_]+")) {
                throw new IllegalStateException("Unexpected wallet transaction index name");
            }
            Integer indexCount = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM INFORMATION_SCHEMA.INDEXES "
                            + "WHERE TABLE_SCHEMA = CURRENT_SCHEMA() AND INDEX_NAME = ?",
                    Integer.class, indexName);
            if (indexCount != null && indexCount > 0) {
                jdbcTemplate.execute("DROP INDEX \"" + indexName + "\"");
            }
        });
        jdbcTemplate.execute("ALTER TABLE employee_wallet_transactions "
                + "ADD CONSTRAINT fk_employee_wallet_tx_request "
                + "FOREIGN KEY (payment_request_id) REFERENCES payment_requests(id)");
    }
}
