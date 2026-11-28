package com.payflow.notification;

import com.payflow.user.AppUser;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NotificationRepository extends JpaRepository<Notification, UUID> {
    List<Notification> findByRecipientOrderByCreatedAtDesc(AppUser recipient);
    long countByRecipientAndReadAtIsNull(AppUser recipient);
}
