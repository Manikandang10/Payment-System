package com.payflow.wallet;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EmployeeWalletTransactionRepository extends JpaRepository<EmployeeWalletTransaction, UUID> {
    List<EmployeeWalletTransaction> findByWalletOrderByCreatedAtDesc(EmployeeWallet wallet);
    Optional<EmployeeWalletTransaction> findByPaymentRequest_IdAndType(UUID paymentRequestId, String type);
}
