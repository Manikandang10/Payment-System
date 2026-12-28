package com.payflow.settlement;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "settlement_documents")
public class SettlementDocument {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "settlement_id", nullable = false)
    private ExpenseSettlement settlement;

    @Column(name = "file_name", nullable = false, length = 255)
    private String fileName;

    @Column(name = "storage_name", nullable = false, unique = true, length = 80)
    private String storageName;

    @Column(name = "content_type", nullable = false, length = 100)
    private String contentType;

    @Column(nullable = false)
    private long size;

    @Column(name = "uploaded_by", nullable = false, length = 255)
    private String uploadedBy;

    @Column(name = "uploaded_at", nullable = false)
    private Instant uploadedAt = Instant.now();

    protected SettlementDocument() {}

    public SettlementDocument(ExpenseSettlement settlement, String fileName, String storageName,
                              String contentType, long size, String uploadedBy) {
        this.settlement = settlement;
        this.fileName = fileName;
        this.storageName = storageName;
        this.contentType = contentType;
        this.size = size;
        this.uploadedBy = uploadedBy;
    }

    public UUID getId() { return id; }
    public ExpenseSettlement getSettlement() { return settlement; }
    public String getFileName() { return fileName; }
    public String getStorageName() { return storageName; }
    public String getContentType() { return contentType; }
    public long getSize() { return size; }
    public String getUploadedBy() { return uploadedBy; }
    public Instant getUploadedAt() { return uploadedAt; }
}

