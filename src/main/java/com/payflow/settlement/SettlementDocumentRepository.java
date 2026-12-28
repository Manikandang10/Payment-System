package com.payflow.settlement;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SettlementDocumentRepository extends JpaRepository<SettlementDocument, UUID> {
    List<SettlementDocument> findBySettlement_IdOrderByUploadedAtAsc(UUID settlementId);
    Optional<SettlementDocument> findByIdAndSettlement_Id(UUID id, UUID settlementId);
}

