package com.payflow.api;

import com.payflow.employee.Employee;
import com.payflow.employee.EmployeeRepository;
import com.payflow.organization.Organization;
import com.payflow.organization.OrganizationRepository;
import com.payflow.payment.PaymentRequest;
import com.payflow.payment.PaymentRequestRepository;
import com.payflow.payment.PaymentStatus;
import com.payflow.payment.ApprovalComment;
import com.payflow.payment.ApprovalCommentRepository;
import com.payflow.settlement.ExpenseSettlement;
import com.payflow.settlement.ExpenseSettlementRepository;
import com.payflow.settlement.SettlementDocument;
import com.payflow.settlement.SettlementDocumentRepository;
import com.payflow.settlement.SettlementDocumentStorage;
import com.payflow.wallet.Wallet;
import com.payflow.wallet.WalletRepository;
import com.payflow.wallet.EmployeeWallet;
import com.payflow.wallet.EmployeeWalletRepository;
import com.payflow.wallet.EmployeeWalletTransaction;
import com.payflow.wallet.EmployeeWalletTransactionRepository;
import com.payflow.user.AppUser;
import com.payflow.user.UserRole;
import com.payflow.notification.Notification;
import com.payflow.notification.NotificationRepository;
import com.payflow.notification.NotificationService;
import com.payflow.qr.QrCodeService;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ContentDisposition;
import org.springframework.security.core.Authentication;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api")
public class ApiController {
    private final OrganizationRepository organizations;
    private final EmployeeRepository employees;
    private final WalletRepository wallets;
    private final EmployeeWalletRepository employeeWallets;
    private final EmployeeWalletTransactionRepository employeeWalletTransactions;
    private final PaymentRequestRepository requests;
    private final ApprovalCommentRepository approvalComments;
    private final ExpenseSettlementRepository settlements;
    private final SettlementDocumentRepository settlementDocuments;
    private final SettlementDocumentStorage settlementDocumentStorage;
    private final NotificationRepository notifications;
    private final NotificationService notificationService;
    private final QrCodeService qrCodes;
    private final BigDecimal financeApprovalThreshold;

    public ApiController(OrganizationRepository organizations, EmployeeRepository employees,
                         WalletRepository wallets, EmployeeWalletRepository employeeWallets,
                         EmployeeWalletTransactionRepository employeeWalletTransactions, PaymentRequestRepository requests,
                         ApprovalCommentRepository approvalComments, ExpenseSettlementRepository settlements,
                         SettlementDocumentRepository settlementDocuments, SettlementDocumentStorage settlementDocumentStorage,
                         NotificationRepository notifications, NotificationService notificationService,
                         QrCodeService qrCodes,
                         @Value("${payflow.approval.finance-threshold:10000}") BigDecimal financeApprovalThreshold) {
        this.organizations=organizations; this.employees=employees; this.wallets=wallets;
        this.employeeWallets=employeeWallets; this.employeeWalletTransactions=employeeWalletTransactions;
        this.requests=requests; this.approvalComments=approvalComments; this.settlements=settlements;
        this.settlementDocuments=settlementDocuments; this.settlementDocumentStorage=settlementDocumentStorage;
        this.notifications=notifications; this.notificationService=notificationService;
        this.qrCodes=qrCodes;
        this.financeApprovalThreshold=financeApprovalThreshold;
    }

    private Organization organization() {
        return organizations.findAll().stream().findFirst().orElseThrow(() -> new NoSuchElementException("Organization not found"));
    }

    private PaymentRequest findQrVisibleRequest(UUID requestId, Authentication authentication) {
        UserRole role = userRole(authentication);
        if (role == UserRole.ADMIN) {
            throw new AccessDeniedException("QR scanning is not available to administrators.");
        }
        if (role != UserRole.EMPLOYEE && role != UserRole.MANAGER && role != UserRole.FINANCE) {
            throw new AccessDeniedException("QR scanning is not available to this role.");
        }

        Organization activeOrganization = organization();
        PaymentRequest request = requests.findById(requestId)
                .filter(candidate -> candidate.getOrganization().getId().equals(activeOrganization.getId()))
                .orElseThrow(() -> new NoSuchElementException("This QR code does not match an accessible request."));
        if (role == UserRole.EMPLOYEE
                && !request.getEmployee().getId().equals(currentEmployee(authentication).getId())) {
            throw new NoSuchElementException("This QR code does not match an accessible request.");
        }
        return request;
    }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() {
        Organization org=organization();
        Wallet wallet=wallets.findByOrganization(org).orElseThrow();
        List<PaymentRequest> pending=requests.findByOrganizationOrderBySubmittedAtDesc(org).stream()
                .filter(r -> r.getStatus()==PaymentStatus.SUBMITTED).toList();
        Map<String,Object> response=new LinkedHashMap<>();
        response.put("organization", org.getName());
        response.put("availableBalance", wallet.getAvailableBalance());
        response.put("reservedBalance", wallet.getReservedBalance());
        response.put("pendingApprovals", pending.size());
        response.put("pendingAmount", pending.stream().map(PaymentRequest::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add));
        response.put("paidThisMonth", new BigDecimal("864500.00"));
        response.put("unsettledAmount", new BigDecimal("96800.00"));
        return response;
    }

    @GetMapping("/organizations")
    public List<Organization> organizations() { return organizations.findAll(); }

    @GetMapping("/employees")
    public List<Map<String,Object>> employeeList() {
        return employees.findAll().stream().map(employee -> {
            Map<String,Object> row=new LinkedHashMap<>();
            row.put("id",employee.getId()); row.put("name",employee.getName());
            row.put("employeeCode",employee.getEmployeeCode()); row.put("department",employee.getDepartment());
            row.put("bankStatus",employee.getBankStatus()); return row;
        }).toList();
    }

    @PostMapping("/employees")
    @Transactional
    public ResponseEntity<Map<String,Object>> addEmployee(@RequestBody @Valid EmployeeRequest input) {
        Employee employee=employees.save(new Employee(organization(), input.name(), input.employeeCode(), input.department()));
        employeeWallets.save(new EmployeeWallet(employee));
        return ResponseEntity.status(201).body(Map.of("id",employee.getId(),"name",employee.getName(),"employeeCode",employee.getEmployeeCode()));
    }

    @GetMapping("/wallet/employee-wallets")
    @Transactional
    public List<Map<String,Object>> employeeWalletList(Authentication authentication) {
        List<Employee> visibleEmployees = userRole(authentication) == UserRole.ADMIN
                ? organizationEmployees() : List.of(currentEmployee(authentication));
        return employeeWalletSummaries(visibleEmployees);
    }

    @GetMapping("/wallet/managed-employee-wallets")
    @Transactional
    public List<Map<String,Object>> managerEmployeeWalletList(Authentication authentication) {
        if (userRole(authentication) != UserRole.MANAGER) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Only managers can access the employee wallet directory.");
        }
        return employeeWalletSummaries(organizationEmployees());
    }

    private List<Employee> organizationEmployees() {
        UUID organizationId = organization().getId();
        return employees.findAll().stream()
                .filter(employee -> employee.getOrganization().getId().equals(organizationId))
                .toList();
    }

    private List<Map<String,Object>> employeeWalletSummaries(List<Employee> visibleEmployees) {
        return visibleEmployees.stream().map(employee -> {
            EmployeeWallet wallet = employeeWallets.findByEmployee(employee)
                    .orElseGet(() -> employeeWallets.save(new EmployeeWallet(employee)));
            Map<String,Object> row = new LinkedHashMap<>();
            row.put("employeeId", employee.getId());
            row.put("employeeName", employee.getName());
            row.put("employeeCode", employee.getEmployeeCode());
            row.put("department", employee.getDepartment());
            row.put("balance", wallet.getBalance());
            row.put("currency", wallet.getCurrency());
            List<PaymentRequest> pendingClaims = requests.findByOrganizationOrderBySubmittedAtDesc(employee.getOrganization())
                    .stream()
                    .filter(request -> request.getEmployee().getId().equals(employee.getId()))
                    .filter(request -> request.getStatus() == PaymentStatus.SUBMITTED)
                    .toList();
            row.put("pendingClaimsAmount", pendingClaims.stream()
                    .map(PaymentRequest::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add));
            row.put("pendingClaimsCount", pendingClaims.size());
            List<EmployeeWalletTransaction> walletHistory =
                    employeeWalletTransactions.findByWalletOrderByCreatedAtDesc(wallet);
            row.put("totalAmountReceived", walletHistory.stream()
                    .filter(transaction -> "CREDIT".equals(transaction.getType()))
                    .map(EmployeeWalletTransaction::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add));
            row.put("totalAmountSpent", walletHistory.stream()
                    .filter(transaction -> "DEBIT".equals(transaction.getType()))
                    .map(EmployeeWalletTransaction::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add));
            row.put("transactions", walletHistory.stream()
                    .map(transaction -> Map.<String,Object>of(
                            "id", transaction.getId(),
                            "requestId", transaction.getPaymentRequest().getId(),
                            "description", transaction.getDescription(),
                            "amount", transaction.getAmount(),
                            "type", transaction.getType(),
                            "createdAt", transaction.getCreatedAt()))
                    .toList());
            return row;
        }).toList();
    }

    @GetMapping("/wallet/balance")
    public Map<String,Object> walletBalance() {
        Wallet wallet=wallets.findByOrganization(organization()).orElseThrow();
        return Map.of("availableBalance",wallet.getAvailableBalance(),"reservedBalance",wallet.getReservedBalance(),
                "currency",wallet.getCurrency(),"status",wallet.getStatus());
    }

    @PostMapping("/wallet/funding")
    @Transactional
    public ResponseEntity<Map<String,Object>> fundWallet(@RequestBody @Valid FundingRequest input) {
        Wallet wallet=wallets.findByOrganization(organization()).orElseThrow();
        wallet.fund(input.amount());
        wallets.save(wallet);
        return ResponseEntity.status(201).body(Map.of("status","CONFIRMED","amount",input.amount(),
                "availableBalance",wallet.getAvailableBalance(),"reference",input.reference()));
    }

    @GetMapping("/wallet/transactions")
    public List<Map<String,Object>> transactions() {
        return List.of(
            Map.of("title","Advance paid","amount",-24500.00,"type","OUT","createdAt","2026-11-26T11:32:00Z"),
            Map.of("title","Wallet funded","amount",500000.00,"type","IN","createdAt","2026-11-26T09:15:00Z"),
            Map.of("title","Expense settlement","amount",-3240.00,"type","OUT","createdAt","2026-11-25T17:48:00Z")
        );
    }

    @PostMapping("/qr/requests/issue")
    public Map<String, Object> issueRequestQr(@RequestBody @Valid QrIssueRequest input,
                                              Authentication authentication) {
        PaymentRequest request = findQrVisibleRequest(input.requestId(), authentication);
        QrCodeService.IssuedCode code = qrCodes.issue(request.getId());
        return Map.of("payload", code.payload(), "expiresAt", code.expiresAt());
    }

    @PostMapping("/qr/resolve")
    public Map<String, Object> resolveRequestQr(@RequestBody @Valid QrResolveRequest input,
                                                Authentication authentication) {
        QrCodeService.VerifiedCode verified = qrCodes.verify(input.payload());
        PaymentRequest request = findQrVisibleRequest(verified.requestId(), authentication);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("reference", request.getId());
        result.put("employeeName", request.getEmployee().getName());
        result.put("purpose", request.getPurpose());
        result.put("amount", request.getAmount());
        result.put("status", request.getStatus().name());
        result.put("approvalLevel", request.getApprovalStage());
        result.put("submittedAt", request.getSubmittedAt());
        result.put("codeExpiresAt", verified.expiresAt());
        return result;
    }

    @GetMapping("/requests")
    public List<Map<String,Object>> requestList(Authentication authentication) {
        List<PaymentRequest> organizationRequests =
                requests.findByOrganizationOrderBySubmittedAtDesc(organization());
        if (isEmployee(authentication)) {
            UUID employeeId = currentEmployee(authentication).getId();
            return organizationRequests.stream()
                    .filter(request -> request.getEmployee().getId().equals(employeeId))
                    .map(this::requestMap).toList();
        }
        return organizationRequests.stream().map(this::requestMap).toList();
    }

    @PostMapping("/requests")
    @Transactional
    public ResponseEntity<Map<String,Object>> createRequest(@RequestBody @Valid AdvanceRequest input,
                                                            Authentication authentication) {
        Employee employee;
        if (userRole(authentication) != UserRole.ADMIN) {
            employee = currentEmployee(authentication);
            if (input.employeeId() != null && !input.employeeId().equals(employee.getId())) {
                return ResponseEntity.status(403).body(Map.of(
                        "message", "You can only submit an advance request for your own employee account."));
            }
        } else {
            if (input.employeeId() == null) {
                return ResponseEntity.badRequest().body(Map.of("message", "Select an employee for this request."));
            }
            employee = employees.findById(input.employeeId()).orElseThrow();
        }
        String department = userRole(authentication) == UserRole.ADMIN
                ? input.department() : employee.getDepartment();
        PaymentRequest request=requests.save(new PaymentRequest(organization(),employee,input.amount(),input.purpose(),department));
        notificationService.notifyRole(UserRole.MANAGER, request, "New approval request",
                "PENDING", UserRole.MANAGER.name());
        return ResponseEntity.status(201).body(requestMap(request));
    }

    @PostMapping("/requests/{id}/resubmit")
    @Transactional
    public ResponseEntity<Map<String,Object>> resubmitRequest(@PathVariable UUID id,
                                                              @RequestBody @Valid ResubmissionRequest input,
                                                              Authentication authentication) {
        PaymentRequest request = requests.findById(id).orElseThrow();
        if (!request.getOrganization().getId().equals(organization().getId())) {
            throw new NoSuchElementException("Payment request not found");
        }
        if (request.getStatus() != PaymentStatus.RETURNED_TO_EMPLOYEE
                || userRole(authentication) == UserRole.ADMIN
                || !request.getEmployee().getId().equals(currentEmployee(authentication).getId())) {
            return ResponseEntity.status(403)
                    .body(Map.of("message", "Only the request owner can resubmit a returned request."));
        }
        AppUser employeeUser = (AppUser) authentication.getPrincipal();
        approvalComments.save(new ApprovalComment(request, "EMPLOYEE", input.comment().trim(),
                employeeUser.getDisplayName(), false));
        request.resubmitToFirstApprover();
        requests.save(request);
        notificationService.notifyRole(UserRole.MANAGER, request, "Resubmitted request awaiting approval",
                "PENDING", UserRole.MANAGER.name());
        return ResponseEntity.ok(requestMap(request));
    }

    @GetMapping("/notifications")
    public Map<String,Object> notificationList(Authentication authentication) {
        AppUser recipient = currentUser(authentication);
        List<Notification> userNotifications = notifications.findByRecipientOrderByCreatedAtDesc(recipient);
        Map<String,Object> response = new LinkedHashMap<>();
        response.put("unreadCount", notifications.countByRecipientAndReadAtIsNull(recipient));
        response.put("notifications", userNotifications.stream().map(this::notificationMap).toList());
        return response;
    }

    @PostMapping("/notifications/read")
    @Transactional
    public Map<String,Object> markNotificationsRead(Authentication authentication) {
        AppUser recipient = currentUser(authentication);
        Instant readAt = Instant.now();
        List<Notification> unread = notifications.findByRecipientOrderByCreatedAtDesc(recipient).stream()
                .filter(notification -> notification.getReadAt() == null)
                .toList();
        unread.forEach(notification -> notification.markRead(readAt));
        notifications.saveAll(unread);
        return Map.of("unreadCount", 0);
    }

    @GetMapping("/approvals/pending")
    public List<Map<String,Object>> pendingApprovals(Authentication authentication) {
        UserRole role = userRole(authentication);
        return requests.findByOrganizationOrderBySubmittedAtDesc(organization()).stream()
                .filter(r -> r.getStatus()==PaymentStatus.SUBMITTED)
                .filter(r -> role == UserRole.ADMIN || r.getApprovalStage().equals(role.name()))
                .filter(r -> role == UserRole.ADMIN
                        || !r.getEmployee().getId().equals(currentEmployee(authentication).getId()))
                .map(this::requestMap).toList();
    }

    @PostMapping("/approvals/{id}/approve")
    @Transactional
    public ResponseEntity<Map<String,Object>> approve(@PathVariable UUID id,
                                                      @RequestBody(required = false) @Valid ApprovalRequest input,
                                                      Authentication authentication) {
        PaymentRequest request=requests.findById(id).orElseThrow();
        if (!request.getOrganization().getId().equals(organization().getId())) {
            throw new NoSuchElementException("Payment request not found");
        }
        if (request.getStatus() != PaymentStatus.SUBMITTED || !canApproveCurrentStage(request, authentication)) {
            return ResponseEntity.status(403).body(Map.of("message", "You cannot approve this request at its current workflow stage."));
        }
        String approvalLevel = request.getApprovalStage();
        if (input != null && input.comment() != null && !input.comment().isBlank()) {
            AppUser approver = (AppUser) authentication.getPrincipal();
            approvalComments.save(new ApprovalComment(request, approvalLevel, input.comment().trim(),
                    approver.getDisplayName(), false));
        }
        if (request.getApprovalStage().equals(UserRole.MANAGER.name())) {
            if (request.getAmount().compareTo(financeApprovalThreshold) > 0) {
                request.advanceToFinanceApproval();
                requests.save(request);
                notificationService.notifyRole(UserRole.FINANCE, request, "Request awaiting Finance approval",
                        "PENDING", UserRole.FINANCE.name());
                return ResponseEntity.ok(requestMap(request));
            }
        }
        EmployeeWallet employeeWallet = employeeWallets.findByEmployee(request.getEmployee())
                .orElseGet(() -> employeeWallets.save(new EmployeeWallet(request.getEmployee())));
        if (employeeWalletTransactions.findByPaymentRequest_IdAndType(request.getId(), "CREDIT").isEmpty()) {
            employeeWallet.credit(request.getAmount());
            employeeWalletTransactions.save(new EmployeeWalletTransaction(employeeWallet, request));
            employeeWallets.save(employeeWallet);
        }
        request.approve();
        requests.save(request);
        notificationService.notifyEmployee(request.getEmployee(), request, "Payment request approved",
                PaymentStatus.APPROVED.name(), "COMPLETED");
        return ResponseEntity.ok(requestMap(request));
    }

    @PostMapping("/approvals/{id}/reject")
    @Transactional
    public ResponseEntity<Map<String,Object>> reject(@PathVariable UUID id,
                                                     @RequestBody @Valid RejectionRequest input,
                                                     Authentication authentication) {
        PaymentRequest request=requests.findById(id).orElseThrow();
        if (!request.getOrganization().getId().equals(organization().getId())) {
            throw new NoSuchElementException("Payment request not found");
        }
        if (request.getStatus() != PaymentStatus.SUBMITTED || !canApproveCurrentStage(request, authentication)) {
            return ResponseEntity.status(403).body(Map.of("message", "You cannot reject this request at its current workflow stage."));
        }
        approvalComments.save(new ApprovalComment(request, request.getApprovalStage(), input.comment().trim(),
                ((AppUser) authentication.getPrincipal()).getDisplayName(), true));
        String rejectedApprovalLevel = request.getApprovalStage();
        request.returnToEmployee();
        requests.save(request);
        notificationService.notifyEmployee(request.getEmployee(), request, "Payment request returned",
                "RETURNED_TO_EMPLOYEE", rejectedApprovalLevel);
        return ResponseEntity.ok(requestMap(request));
    }

    @GetMapping("/settlements")
    @Transactional
    public List<Map<String,Object>> settlementList() {
        UUID organizationId = organization().getId();
        return settlements.findAll().stream()
                .filter(settlement -> settlement.getRequest().getOrganization().getId().equals(organizationId))
                .sorted(Comparator.comparing(ExpenseSettlement::getSubmittedAt).reversed())
                .map(this::settlementMap)
                .toList();
    }

    @GetMapping("/settlements/mine")
    @Transactional
    public List<Map<String,Object>> mySettlementList(Authentication authentication) {
        Employee employee = currentEmployee(authentication);
        return settlements.findAll().stream()
                .filter(settlement -> settlement.getRequest().getEmployee().getId().equals(employee.getId()))
                .sorted(Comparator.comparing(ExpenseSettlement::getSubmittedAt).reversed())
                .map(this::settlementMap)
                .toList();
    }

    @PostMapping("/settlements/mine")
    @Transactional
    public ResponseEntity<?> submitMySettlement(@RequestParam UUID requestId,
                                                 @RequestParam @jakarta.validation.constraints.DecimalMin("0.00") BigDecimal actualAmount,
                                                 @RequestPart("file") MultipartFile file,
                                                 Authentication authentication) {
        if (actualAmount.signum() < 0) {
            return ResponseEntity.badRequest().body(Map.of("message", "Expense amount cannot be negative."));
        }
        Employee employee = currentEmployee(authentication);
        PaymentRequest request = requests.findById(requestId)
                .orElseThrow(() -> new NoSuchElementException("Payment request not found"));
        if (!request.getEmployee().getId().equals(employee.getId())) {
            return ResponseEntity.status(403).body(Map.of("message", "You can only submit a claim for your own approved request."));
        }
        if (request.getStatus() != PaymentStatus.APPROVED) {
            return ResponseEntity.badRequest().body(Map.of("message", "Only approved requests can be submitted as expense claims."));
        }
        if (settlements.existsByRequest_Id(request.getId())) {
            return ResponseEntity.status(409).body(Map.of("message", "An expense claim already exists for this request."));
        }
        SettlementDocumentStorage.StoredFile storedFile = settlementDocumentStorage.store(file);
        try {
            ExpenseSettlement settlement = settlements.save(new ExpenseSettlement(request, actualAmount));
            settlementDocuments.save(new SettlementDocument(settlement, storedFile.fileName(), storedFile.storageName(),
                    storedFile.contentType(), storedFile.size(), currentUser(authentication).getDisplayName()));
            return ResponseEntity.status(201).body(settlementMap(settlement));
        } catch (RuntimeException exception) {
            settlementDocumentStorage.delete(storedFile.storageName());
            throw exception;
        }
    }

    @PostMapping("/settlements")
    public ResponseEntity<ExpenseSettlement> submitSettlement(@RequestBody @Valid SettlementRequest input) {
        PaymentRequest request=requests.findById(input.requestId()).orElseThrow();
        return ResponseEntity.status(201).body(settlements.save(new ExpenseSettlement(request,input.actualAmount())));
    }

    private Map<String,Object> settlementMap(ExpenseSettlement settlement) {
        Map<String,Object> map = new LinkedHashMap<>();
        map.put("id", settlement.getId());
        map.put("request", requestMap(settlement.getRequest()));
        map.put("actualAmount", settlement.getActualAmount());
        map.put("status", settlement.getStatus());
        map.put("submittedAt", settlement.getSubmittedAt());
        map.put("documents", settlementDocuments.findBySettlement_IdOrderByUploadedAtAsc(settlement.getId())
                .stream().map(this::settlementDocumentMap).toList());
        return map;
    }

    @PostMapping("/settlements/{id}/documents")
    @Transactional
    public ResponseEntity<?> addSettlementDocument(@PathVariable UUID id, @RequestPart("file") MultipartFile file,
                                                   Authentication authentication) {
        ExpenseSettlement settlement = findAccessibleSettlement(id, authentication);
        if (!"SUBMITTED".equals(settlement.getStatus())) {
            return ResponseEntity.status(409).body(Map.of("message", "Documents cannot be added after this claim is finally approved."));
        }
        SettlementDocumentStorage.StoredFile storedFile = settlementDocumentStorage.store(file);
        try {
            SettlementDocument document = settlementDocuments.save(new SettlementDocument(settlement,
                    storedFile.fileName(), storedFile.storageName(), storedFile.contentType(), storedFile.size(),
                    currentUser(authentication).getDisplayName()));
            return ResponseEntity.status(201).body(settlementDocumentMap(document));
        } catch (RuntimeException exception) {
            settlementDocumentStorage.delete(storedFile.storageName());
            throw exception;
        }
    }

    @GetMapping("/settlements/{settlementId}/documents/{documentId}")
    @Transactional
    public ResponseEntity<byte[]> downloadSettlementDocument(@PathVariable UUID settlementId,
                                                              @PathVariable UUID documentId,
                                                              Authentication authentication) {
        findAccessibleSettlement(settlementId, authentication);
        SettlementDocument document = settlementDocuments.findByIdAndSettlement_Id(documentId, settlementId)
                .orElseThrow(() -> new NoSuchElementException("Settlement document not found"));
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(document.getContentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename(document.getFileName()).build().toString())
                .header("X-Content-Type-Options", "nosniff")
                .body(settlementDocumentStorage.read(document.getStorageName()));
    }

    private ExpenseSettlement findAccessibleSettlement(UUID id, Authentication authentication) {
        ExpenseSettlement settlement = settlements.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Settlement not found"));
        if (!settlement.getRequest().getOrganization().getId().equals(organization().getId())) {
            throw new NoSuchElementException("Settlement not found");
        }
        UserRole role = userRole(authentication);
        boolean canReview = role == UserRole.ADMIN || role == UserRole.FINANCE || role == UserRole.MANAGER;
        AppUser user = currentUser(authentication);
        boolean isOwner = user.getEmployee() != null
                && settlement.getRequest().getEmployee().getId().equals(user.getEmployee().getId());
        if (!canReview && !isOwner) {
            throw new AccessDeniedException("You cannot access documents for this settlement.");
        }
        return settlement;
    }

    private Map<String,Object> settlementDocumentMap(SettlementDocument document) {
        Map<String,Object> map = new LinkedHashMap<>();
        map.put("id", document.getId());
        map.put("fileName", document.getFileName());
        map.put("contentType", document.getContentType());
        map.put("size", document.getSize());
        map.put("uploadedBy", document.getUploadedBy());
        map.put("uploadedAt", document.getUploadedAt());
        return map;
    }

    @PostMapping("/settlements/{id}/verify")
    @Transactional
    public ResponseEntity<?> verifySettlement(@PathVariable UUID id) {
        ExpenseSettlement settlement=settlements.findById(id).orElseThrow();
        if (!"SUBMITTED".equals(settlement.getStatus())) {
            return ResponseEntity.status(409).body(Map.of("message", "This settlement has already been verified."));
        }
        PaymentRequest request = settlement.getRequest();
        if (request.getStatus() != PaymentStatus.APPROVED) {
            return ResponseEntity.badRequest().body(Map.of("message", "Only approved requests can be settled."));
        }
        EmployeeWallet employeeWallet = employeeWallets.findByEmployee(request.getEmployee()).orElseThrow();
        if (!employeeWallet.canDebit(settlement.getActualAmount())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Settlement amount exceeds the employee's available wallet balance."));
        }
        if (settlement.getActualAmount().signum() > 0) {
            employeeWallet.debit(settlement.getActualAmount());
            employeeWalletTransactions.save(new EmployeeWalletTransaction(
                    employeeWallet, request, "DEBIT", settlement.getActualAmount(),
                    "Expense settlement · " + request.getPurpose()));
            employeeWallets.save(employeeWallet);
        }
        settlement.verify();
        return ResponseEntity.ok(settlements.save(settlement));
    }

    private Map<String,Object> requestMap(PaymentRequest request) {
        Map<String,Object> map=new LinkedHashMap<>();
        map.put("id",request.getId()); map.put("employeeName",request.getEmployee().getName());
        map.put("employeeId",request.getEmployee().getId());
        map.put("employeeCode",request.getEmployee().getEmployeeCode()); map.put("department",request.getDepartment());
        map.put("purpose",request.getPurpose()); map.put("amount",request.getAmount());
        map.put("status",request.getStatus().name()); map.put("approvalStage",request.getApprovalStage());
        map.put("approvalStatus",request.getApprovalStatus());
        map.put("approvalStatusLabel",approvalStatusLabel(request));
        map.put("approvalComments",approvalComments.findByPaymentRequest_IdOrderByCreatedAtAsc(request.getId())
                .stream().map(comment -> Map.<String,Object>of(
                        "approvalLevel", comment.getApprovalLevel(),
                        "comment", comment.getComment(),
                        "approverName", comment.getApproverName(),
                        "createdAt", comment.getCreatedAt(),
                        "rejection", comment.isRejection())).toList());
        map.put("submittedAt",request.getSubmittedAt()); return map;
    }

    private Map<String,Object> notificationMap(Notification notification) {
        Map<String,Object> map = new LinkedHashMap<>();
        map.put("id", notification.getId());
        map.put("requestId", notification.getPaymentRequest().getId());
        map.put("title", notification.getTitle());
        map.put("employeeName", notification.getEmployeeName());
        map.put("purpose", notification.getPurpose());
        map.put("amount", notification.getAmount());
        map.put("status", notification.getStatus());
        map.put("approvalLevel", notification.getApprovalLevel());
        map.put("createdAt", notification.getCreatedAt());
        map.put("readAt", notification.getReadAt());
        return map;
    }

    private String approvalStatusLabel(PaymentRequest request) {
        return switch (request.getApprovalStatus()) {
            case "WAITING_FOR_APPROVAL" -> "Waiting for Approval · " + request.getApprovalStage();
            case "APPROVED" -> "Approved";
            case "REJECTED" -> "Rejected";
            case "RETURNED_TO_EMPLOYEE" -> "Returned to Employee";
            default -> request.getApprovalStatus();
        };
    }

    private boolean isEmployee(Authentication authentication) {
        return authentication.getPrincipal() instanceof AppUser user && user.getRole() == UserRole.EMPLOYEE;
    }

    private Employee currentEmployee(Authentication authentication) {
        if (authentication.getPrincipal() instanceof AppUser user && user.getEmployee() != null) {
            return user.getEmployee();
        }
        throw new AccessDeniedException("Account is not linked to an employee record.");
    }

    private UserRole userRole(Authentication authentication) {
        if (authentication.getPrincipal() instanceof AppUser user) {
            return user.getRole();
        }
        throw new IllegalStateException("Authenticated account has no assigned role");
    }

    private AppUser currentUser(Authentication authentication) {
        if (authentication.getPrincipal() instanceof AppUser user) {
            return user;
        }
        throw new IllegalStateException("Authenticated account could not be resolved");
    }

    private boolean canApproveCurrentStage(PaymentRequest request, Authentication authentication) {
        UserRole role = userRole(authentication);
        return role == UserRole.ADMIN || (request.getApprovalStage().equals(role.name())
                && !request.getEmployee().getId().equals(currentEmployee(authentication).getId()));
    }

    public record FundingRequest(@NotNull @DecimalMin("0.01") BigDecimal amount, @NotBlank String reference) {}
    public record AdvanceRequest(UUID employeeId, @NotNull @DecimalMin("0.01") BigDecimal amount,
                                 @NotBlank String purpose, @NotBlank String department) {}
    public record EmployeeRequest(@NotBlank String name, @NotBlank String employeeCode, @NotBlank String department) {}
    public record SettlementRequest(@NotNull UUID requestId, @NotNull @DecimalMin("0.00") BigDecimal actualAmount) {}
    public record RejectionRequest(@NotBlank @Size(max = 2000) String comment) {}
    public record ResubmissionRequest(@NotBlank @Size(max = 2000) String comment) {}
    public record ApprovalRequest(@Size(max = 2000) String comment) {}
    public record QrIssueRequest(@NotNull UUID requestId) {}
    public record QrResolveRequest(@NotBlank @Size(max = 256) String payload) {}
}
