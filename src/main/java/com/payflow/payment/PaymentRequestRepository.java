package com.payflow.payment;

import com.payflow.organization.Organization;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentRequestRepository extends JpaRepository<PaymentRequest, UUID> {
    List<PaymentRequest> findByOrganizationOrderBySubmittedAtDesc(Organization organization);
}
