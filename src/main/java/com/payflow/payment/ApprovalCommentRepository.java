package com.payflow.payment;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ApprovalCommentRepository extends JpaRepository<ApprovalComment, UUID> {
    List<ApprovalComment> findByPaymentRequest_IdOrderByCreatedAtAsc(UUID paymentRequestId);
}
