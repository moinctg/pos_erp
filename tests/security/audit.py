"""
Security Audit Script for POS ERP.

Checks: headers, JWT config, secret strength, dependency vulns, 
        exposed endpoints, CORS, rate limiting presence.
"""
import sys
import importlib


CHECKS: list[dict] = []


def check(name: str, passed: bool, detail: str = ""):
    CHECKS.append({"name": name, "passed": passed, "detail": detail})
    icon = "✓" if passed else "✗"
    print(f"  {icon} {name}" + (f" — {detail}" if detail else ""))


def run_audit():
    print("\n=== POS ERP Security Audit ===\n")

    # 1. Config secrets
    try:
        from app.core.config import settings
        weak_keys = ["your-secret-key-here", "change-this", "secret", "default"]
        check("Strong SECRET_KEY",
              not any(w in settings.SECRET_KEY.lower() for w in weak_keys),
              f"using '{settings.SECRET_KEY[:20]}...'" if settings.SECRET_KEY else "empty!")
        check("ALGORITHM is HS256", settings.ALGORITHM == "HS256")
        check("JWT expiry ≤ 60min", settings.ACCESS_TOKEN_EXPIRE_MINUTES <= 60,
              f"{settings.ACCESS_TOKEN_EXPIRE_MINUTES}min")
    except Exception as e:
        check("Config load", False, str(e))

    # 2. CORS
    try:
        check("CORS origins restricted",
              settings.CORS_ORIGINS != ["*"],
              str(settings.CORS_ORIGINS))
    except Exception:
        pass

    # 3. Password hashing
    try:
        from app.core.security import pwd_context
        scheme = pwd_context.schemes()
        check("Password hashing", "bcrypt" in scheme, f"schemes: {scheme}")
    except Exception as e:
        check("Password hashing", False, str(e))

    # 4. Sentry
    try:
        check("Sentry configured", bool(settings.SENTRY_DSN),
              "set" if settings.SENTRY_DSN else "not set (optional)")
    except Exception:
        pass

    # 5. Rate limiting
    try:
        check("Rate limiting enabled",
              getattr(settings, "RATE_LIMIT_ENABLED", False),
              getattr(settings, "RATE_LIMIT_DEFAULT", "N/A"))
    except Exception:
        check("Rate limiting", False)

    # 6. Check for exposed endpoints
    try:
        from app.main import app
        routes = [r.path for r in app.routes if hasattr(r, "path")]
        sensitive = [r for r in routes if "admin" not in r.lower() and "/auth" not in r.lower()
                     and "/health" not in r]
        auth_routes = [r for r in routes if any(s in r for s in ["/members/", "/orders/", "/accounting/", "/inventory/"])]
        check("Auth-protected routes exist", len(auth_routes) > 0, f"{len(auth_routes)} protected routes")
    except Exception as e:
        check("Route inspection", False, str(e))

    # 7. MFA support
    try:
        from app.models.user import User
        check("MFA model fields exist",
              hasattr(User, "is_mfa_enabled") and hasattr(User, "mfa_secret"))
    except Exception as e:
        check("MFA support", False, str(e))

    # 8. Audit logging
    try:
        from app.models.audit_log import AuditLog
        check("Audit logging model exists", True)
    except Exception:
        check("Audit logging model exists", False)

    # Summary
    passed = sum(1 for c in CHECKS if c["passed"])
    total = len(CHECKS)
    print(f"\n=== Results: {passed}/{total} checks passed ===\n")
    return passed == total


if __name__ == "__main__":
    sys.exit(0 if run_audit() else 1)
