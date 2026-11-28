package com.payflow.employee;

import com.payflow.organization.Organization;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity @Table(name="employees")
public class Employee {
    @Id @GeneratedValue(strategy=GenerationType.UUID) private UUID id;
    @ManyToOne(optional=false) @JoinColumn(name="organization_id") private Organization organization;
    @Column(nullable=false) private String name;
    @Column(unique=true) private String employeeCode;
    private String department;
    private String bankStatus = "VERIFIED";
    private Instant createdAt = Instant.now();

    protected Employee() {}
    public Employee(Organization organization, String name, String employeeCode, String department) {
        this.organization=organization; this.name=name; this.employeeCode=employeeCode; this.department=department;
    }
    public UUID getId() { return id; }
    public Organization getOrganization() { return organization; }
    public String getName() { return name; }
    public String getEmployeeCode() { return employeeCode; }
    public String getDepartment() { return department; }
    public String getBankStatus() { return bankStatus; }
}
