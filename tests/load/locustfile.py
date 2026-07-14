"""Locust load test for POS ERP.

Usage:
    locust -f tests/load/locustfile.py --host=http://localhost:8000
"""
import random
from locust import HttpUser, task, between


class StorefrontUser(HttpUser):
    wait_time = between(1, 3)

    def on_start(self):
        self.client.get("/health")
        self.products = []

    @task(5)
    def browse_products(self):
        self.client.get("/api/v1/products/", params={"limit": 20}, name="List Products")

    @task(3)
    def view_categories(self):
        self.client.get("/api/v1/products/categories", name="List Categories")

    @task(3)
    def view_product(self):
        if not self.products:
            resp = self.client.get("/api/v1/products/", params={"limit": 10})
            if resp.ok:
                data = resp.json()
                self.products = data if isinstance(data, list) else data.get("items", [])
        if self.products:
            pid = random.choice(self.products)["id"]
            self.client.get(f"/api/v1/products/{pid}", name="Get Product Detail")


class AdminApiUser(HttpUser):
    wait_time = between(2, 5)
    token = None
    admin_token = None

    def on_start(self):
        resp = self.client.post("/api/v1/auth/login", json={
            "username": "admin", "password": "Admin@123"
        }, name="Admin Login")
        if resp.ok:
            self.token = resp.json().get("access_token", "")
            self.headers = {"Authorization": f"Bearer {self.token}"}

    @task(2)
    def list_members(self):
        if self.token:
            self.client.get("/api/v1/members/", headers=self.headers, name="List Members")

    @task(2)
    def list_products(self):
        if self.token:
            self.client.get("/api/v1/products/", headers=self.headers, name="List Products (admin)")

    @task(1)
    def dashboard_summary(self):
        if self.token:
            self.client.get("/api/v1/dashboard/summary", headers=self.headers, name="Dashboard Summary")

    @task(1)
    def inventory_alert(self):
        if self.token:
            self.client.get("/api/v1/inventory/low-stock-alerts", headers=self.headers, name="Low Stock Alerts")

    @task(1)
    def accounting_trial(self):
        if self.token:
            self.client.get("/api/v1/accounting/trial-balance", headers=self.headers, name="Trial Balance")
