package com.payflow.settlement;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ExpenseSettlementRepository extends JpaRepository<ExpenseSettlement, UUID> {
    boolean existsByRequest_Id(UUID requestId);
}
