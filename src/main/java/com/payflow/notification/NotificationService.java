package com.payflow.notification;

import com.payflow.employee.Employee;
import com.payflow.payment.PaymentRequest;
import com.payflow.user.AppUser;
import com.payflow.user.AppUserRepository;
import com.payflow.user.UserRole;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class NotificationService {
    private final AppUserRepository users;
    private final NotificationRepository notifications;

    public NotificationService(AppUserRepository users, NotificationRepository notifications) {
        this.users = users;
        this.notifications = notifications;
    }

    public void notifyRole(UserRole role, PaymentRequest request, String title,
                           String status, String approvalLevel) {
        saveFor(users.findByRole(role).stream()
                        .filter(recipient -> recipient.getEmployee() == null
                                || !recipient.getEmployee().getId().equals(request.getEmployee().getId()))
                        .toList(),
                request, title, status, approvalLevel);
    }

    public void notifyEmployee(Employee employee, PaymentRequest request, String title,
                               String status, String approvalLevel) {
        saveFor(users.findByEmployee(employee), request, title, status, approvalLevel);
    }

    private void saveFor(List<AppUser> recipients, PaymentRequest request, String title,
                         String status, String approvalLevel) {
        recipients.forEach(recipient -> notifications.save(
                new Notification(recipient, request, title, status, approvalLevel)));
    }
}
