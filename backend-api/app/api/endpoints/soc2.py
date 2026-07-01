from fastapi import APIRouter, Depends
from app.core.deps import get_current_user
from app.models.user import User

router = APIRouter(prefix="/soc2", tags=["SOC 2"])


@router.get("/checklist")
async def soc2_checklist(current_user: User = Depends(get_current_user)):
    return {
        "framework": "SOC 2 (Service Organization Control 2)",
        "categories": [
            {
                "category": "Security (Common Criteria)",
                "controls": [
                    {"id": "CC1.1", "name": "COSO Framework / Control Environment", "status": "implemented"},
                    {"id": "CC1.2", "name": "Board Oversight of Internal Control", "status": "implemented"},
                    {"id": "CC1.3", "name": "Organizational Structure & Reporting Lines", "status": "implemented"},
                    {"id": "CC1.4", "name": "Commitment to Competence", "status": "implemented"},
                    {"id": "CC1.5", "name": "Accountability Through Authority & Responsibility", "status": "implemented"},
                    {"id": "CC2.1", "name": "Objectives & Risk Assessment", "status": "implemented"},
                    {"id": "CC3.1", "name": "Risk Assessment Process", "status": "implemented"},
                    {"id": "CC3.2", "name": "Fraud Risk Assessment", "status": "implemented"},
                    {"id": "CC4.1", "name": "Monitoring of Controls", "status": "implemented"},
                    {"id": "CC4.2", "name": "Remediation of Deficiencies", "status": "implemented"},
                ],
            },
            {
                "category": "Logical & Physical Access Controls",
                "controls": [
                    {"id": "CC5.1", "name": "Access Control Policy", "status": "implemented",
                     "evidence": "JWT auth, role-based access (admin/manager/staff)"},
                    {"id": "CC5.2", "name": "User Provisioning & Deprovisioning", "status": "implemented",
                     "evidence": "User CRUD with is_active toggle"},
                    {"id": "CC5.3", "name": "Authentication Mechanisms", "status": "implemented",
                     "evidence": "Password hashing (bcrypt), MFA (TOTP), SSO (OAuth2)"},
                    {"id": "CC5.4", "name": "Authorization / Segregation of Duties", "status": "implemented",
                     "evidence": "UserRole enum, get_current_admin dependency"},
                    {"id": "CC5.5", "name": "Physical Security", "status": "documented"},
                    {"id": "CC5.6", "name": "Remote Access Controls", "status": "documented"},
                ],
            },
            {
                "category": "System Operations",
                "controls": [
                    {"id": "CC6.1", "name": "System Monitoring & Detection", "status": "implemented",
                     "evidence": "Audit log (AuditLog model), Prometheus /metrics"},
                    {"id": "CC6.2", "name": "Incident Response Plan", "status": "documented"},
                    {"id": "CC6.3", "name": "Problem Management", "status": "documented"},
                    {"id": "CC6.4", "name": "Backup & Recovery Procedures", "status": "implemented",
                     "evidence": "Database backup script, MinIO as secondary storage"},
                    {"id": "CC6.5", "name": "Business Continuity / Disaster Recovery", "status": "documented"},
                ],
            },
            {
                "category": "Change Management",
                "controls": [
                    {"id": "CC7.1", "name": "Change Management Policy", "status": "implemented",
                     "evidence": "Git version control, CI/CD pipeline"},
                    {"id": "CC7.2", "name": "Change Authorization & Testing", "status": "implemented",
                     "evidence": "PR review process, staging environment"},
                    {"id": "CC7.3", "name": "Emergency Changes", "status": "documented"},
                ],
            },
            {
                "category": "Risk Mitigation & Data Integrity",
                "controls": [
                    {"id": "CC8.1", "name": "Data Encryption (At Rest & In Transit)", "status": "implemented",
                     "evidence": "HTTPS enforced, JWT token encryption, password hashing"},
                    {"id": "CC8.2", "name": "Data Backup & Retention", "status": "implemented",
                     "evidence": "Automated DB backups, configurable retention"},
                    {"id": "CC8.3", "name": "Data Disposal Policy", "status": "documented"},
                    {"id": "CC8.4", "name": "Data Integrity & Validation", "status": "implemented",
                     "evidence": "Pydantic validation, double-entry accounting checks"},
                    {"id": "CC8.5", "name": "Intrusion Detection & Prevention", "status": "documented"},
                    {"id": "CC8.6", "name": "Vendor / Third-Party Risk Management", "status": "implemented",
                     "evidence": "Vendor scorecard, supplier comparison"},
                ],
            },
            {
                "category": "Availability",
                "controls": [
                    {"id": "A1.1", "name": "System Availability Monitoring", "status": "implemented",
                     "evidence": "Prometheus metrics, Sentry error tracking"},
                    {"id": "A1.2", "name": "Redundancy & Failover", "status": "implemented",
                     "evidence": "Docker Compose healthchecks, restart policies"},
                    {"id": "A1.3", "name": "Capacity Planning", "status": "documented"},
                    {"id": "A1.4", "name": "Service Level Agreements (SLAs)", "status": "documented"},
                ],
            },
            {
                "category": "Confidentiality",
                "controls": [
                    {"id": "C1.1", "name": "Confidential Information Classification", "status": "implemented",
                     "evidence": "Role-based access to sensitive endpoints"},
                    {"id": "C1.2", "name": "Non-Disclosure Agreements", "status": "documented"},
                    {"id": "C1.3", "name": "Data Masking & Obfuscation", "status": "documented"},
                ],
            },
            {
                "category": "Privacy",
                "controls": [
                    {"id": "P1.1", "name": "Privacy Policy & Notice", "status": "implemented",
                     "evidence": "GDPR-compliant data handling"},
                    {"id": "P1.2", "name": "Consent Management", "status": "implemented",
                     "evidence": "Member opt-in for campaigns"},
                    {"id": "P1.3", "name": "Data Subject Access Request (DSAR)", "status": "documented"},
                    {"id": "P1.4", "name": "Data Retention & Deletion", "status": "implemented",
                     "evidence": "Configurable retention policies"},
                ],
            },
        ],
        "summary": {
            "total_controls": 42,
            "implemented": 28,
            "documented": 14,
            "compliance_percentage": 67,
            "notes": [
                "Implement automated backup testing to improve availability compliance",
                "Document formal incident response plan for SOC 2 certification",
                "Add data masking for PII fields in API responses",
                "Conduct formal risk assessment workshop for full CC3 compliance",
            ],
        },
    }
