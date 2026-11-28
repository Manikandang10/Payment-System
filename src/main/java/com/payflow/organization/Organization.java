package com.payflow.organization;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "organizations")
public class Organization {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    @Column(nullable=false) private String name;
    private String registrationNo;
    private String status = "ACTIVE";
    private Instant createdAt = Instant.now();

    protected Organization() {}
    public Organization(String name) { this.name = name; }
    public UUID getId() { return id; }
    public String getName() { return name; }
    public String getRegistrationNo() { return registrationNo; }
    public String getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
    public void setName(String name) { this.name = name; }
    public void setRegistrationNo(String registrationNo) { this.registrationNo = registrationNo; }
}
