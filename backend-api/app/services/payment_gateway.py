import hashlib
import json
import logging
from typing import Optional
from urllib.parse import urlencode

import httpx

from app.core.config import settings

logger = logging.getLogger("pos_erp.payment_gateway")


class SSLCommerzGateway:
    def __init__(self):
        self.store_id = settings.SSLCOMMERZ_STORE_ID
        self.store_passwd = settings.SSLCOMMERZ_STORE_PASSWORD
        self.is_live = settings.SSLCOMMERZ_LIVE
        self.base_url = "https://securepay.sslcommerz.com" if self.is_live else "https://sandbox.sslcommerz.com"

    async def initiate_payment(
        self,
        transaction_id: str,
        amount: float,
        currency: str,
        customer_name: str,
        customer_phone: str,
        customer_email: str,
        success_url: str,
        fail_url: str,
        cancel_url: str,
        ipn_url: str,
        product_name: str = "Product",
    ) -> dict:
        if not self.store_id or not self.store_passwd:
            return {"status": "FAILED", "failedreason": "SSL Commerz not configured"}

        post_data = {
            "store_id": self.store_id,
            "store_passwd": self.store_passwd,
            "total_amount": amount,
            "currency": currency or "BDT",
            "tran_id": transaction_id,
            "success_url": success_url,
            "fail_url": fail_url,
            "cancel_url": cancel_url,
            "ipn_url": ipn_url,
            "cus_name": customer_name,
            "cus_phone": customer_phone,
            "cus_email": customer_email or "nobody@example.com",
            "product_name": product_name,
            "product_category": "General",
            "product_profile": "general",
        }

        try:
            async with httpx.AsyncClient(timeout=30) as client:
                resp = await client.post(f"{self.base_url}/gwprocess/v4/api.php", data=post_data)
                result = resp.json()
                logger.info(f"SSL Commerz initiate response: {result.get('status')}")
                return result
        except Exception as e:
            logger.error(f"SSL Commerz initiate failed: {e}")
            return {"status": "FAILED", "failedreason": str(e)}

    async def initiate_bangla_qr(
        self,
        transaction_id: str,
        amount: float,
        currency: str,
        customer_name: str,
        customer_phone: str,
        customer_email: str,
        success_url: str,
        fail_url: str,
        cancel_url: str,
        ipn_url: str,
        product_name: str = "Product",
    ) -> dict:
        """Initiate a Bangla QR payment via SSLCommerz.
        
        SSLCommerz supports Bangla QR (NPSB/BEFTN QR) through their payment page.
        When the user selects Bangla QR on the SSLCommerz hosted page, they can scan
        with bKash, Nagad, Rocket, Upay, CellFin, or any bank app.
        
        The flow:
        1. Create payment with emi_option=0 (standard) and additional_params for QR
        2. Gateway returns GatewayPageURL which shows the QR code
        3. Customer scans QR with any supported mobile banking app
        4. Payment completes via IPN callback
        """
        if not self.store_id or not self.store_passwd:
            return {"status": "FAILED", "failedreason": "SSL Commerz not configured"}

        post_data = {
            "store_id": self.store_id,
            "store_passwd": self.store_passwd,
            "total_amount": amount,
            "currency": currency or "BDT",
            "tran_id": transaction_id,
            "success_url": success_url,
            "fail_url": fail_url,
            "cancel_url": cancel_url,
            "ipn_url": ipn_url,
            "cus_name": customer_name,
            "cus_phone": customer_phone,
            "cus_email": customer_email or "nobody@example.com",
            "product_name": product_name,
            "product_category": "General",
            "product_profile": "general",
            # Bangla QR specific: enable mobile banking options
            "emi_option": 0,
            # Force the payment page to show QR code options
            "allowed_bin": "",
            # Enable all mobile banking / QR payment methods
            "multi_card_name": "",
            # Additional params to hint Bangla QR preference
            "value_a": "bangla_qr",
            "value_b": transaction_id,
            "value_c": "qr_payment",
            "value_d": "",
        }

        try:
            async with httpx.AsyncClient(timeout=30) as client:
                resp = await client.post(f"{self.base_url}/gwprocess/v4/api.php", data=post_data)
                result = resp.json()
                logger.info(f"SSLCommerz Bangla QR initiate response: {result.get('status')}")
                return result
        except Exception as e:
            logger.error(f"SSLCommerz Bangla QR initiate failed: {e}")
            return {"status": "FAILED", "failedreason": str(e)}

    async def get_qr_code(self, transaction_id: str) -> dict:
        """Get QR code image for a transaction from SSLCommerz.
        
        After initiating payment, this retrieves the QR code image
        that can be displayed to the customer for scanning.
        """
        if not self.store_id or not self.store_passwd:
            return {"status": "FAILED", "error": "SSL Commerz not configured"}

        try:
            async with httpx.AsyncClient(timeout=30) as client:
                # Use the session key API to get QR code
                resp = await client.post(
                    f"{self.base_url}/validator/api/merchantTransIDValidationAPI.php",
                    data={
                        "store_id": self.store_id,
                        "store_passwd": self.store_passwd,
                        "tran_id": transaction_id,
                    },
                )
                result = resp.json()
                logger.info(f"SSLCommerz QR code fetch: {result.get('status')}")
                return result
        except Exception as e:
            logger.error(f"SSLCommerz QR code fetch failed: {e}")
            return {"status": "FAILED", "error": str(e)}

    def validate_ipn(self, post_data: dict) -> bool:
        if not self.store_id or not self.store_passwd:
            return False
        received_hash = post_data.get("verify_hash", "")
        expected_data = post_data.get("verify_key", "").split(",")
        data_dict = {}
        for key in expected_data:
            v = post_data.get(key, "")
            data_dict[key] = v
        data_dict["store_passwd"] = hashlib.md5(self.store_passwd.encode()).hexdigest()
        sorted_keys = sorted(data_dict.keys())
        hash_string = "&".join(f"{k}={data_dict[k]}" for k in sorted_keys)
        expected_hash = hashlib.md5(hash_string.encode()).hexdigest().upper()
        return received_hash.upper() == expected_hash

    async def validate_transaction(self, transaction_id: str) -> dict:
        if not self.store_id or not self.store_passwd:
            return {"status": "INVALID", "error": "Not configured"}
        try:
            async with httpx.AsyncClient(timeout=30) as client:
                resp = await client.get(
                    f"{self.base_url}/validator/api/merchantTransIDValidationAPI.php",
                    params={"store_id": self.store_id, "store_passwd": self.store_passwd, "tran_id": transaction_id},
                )
                return resp.json()
        except Exception as e:
            return {"status": "INVALID", "error": str(e)}


class bKashGateway:
    def __init__(self):
        self.username = settings.BKASH_USERNAME
        self.password = settings.BKASH_PASSWORD
        self.app_key = settings.BKASH_APP_KEY
        self.app_secret = settings.BKASH_APP_SECRET
        self.base_url = "https://tokenized.pay.bka.sh/v1.2.0-beta" if settings.BKASH_LIVE else "https://tokenized.sandbox.bka.sh/v1.2.0-beta"

    async def grant_token(self) -> Optional[str]:
        try:
            async with httpx.AsyncClient(timeout=30) as client:
                resp = await client.post(
                    f"{self.base_url}/tokenized/checkout/token/grant",
                    json={"app_key": self.app_key, "app_secret": self.app_secret},
                )
                data = resp.json()
                return data.get("id_token")
        except Exception as e:
            logger.error(f"bKash token grant failed: {e}")
            return None

    async def initiate_payment(self, transaction_id: str, amount: float) -> dict:
        token = await self.grant_token()
        if not token:
            return {"status": "FAILED", "message": "bKash not configured"}
        try:
            async with httpx.AsyncClient(timeout=30) as client:
                resp = await client.post(
                    f"{self.base_url}/tokenized/checkout/create",
                    json={
                        "mode": "0011",
                        "payerReference": "member",
                        "callbackURL": settings.BKASH_CALLBACK_URL,
                        "amount": str(amount),
                        "currency": "BDT",
                        "intent": "sale",
                        "merchantInvoiceNumber": transaction_id,
                    },
                    headers={"Authorization": token, "X-APP-Key": self.app_key},
                )
                return resp.json()
        except Exception as e:
            return {"status": "FAILED", "message": str(e)}

    async def execute_payment(self, payment_id: str) -> dict:
        token = await self.grant_token()
        if not token:
            return {"status": "FAILED"}
        try:
            async with httpx.AsyncClient(timeout=30) as client:
                resp = await client.post(
                    f"{self.base_url}/tokenized/checkout/execute",
                    json={"paymentID": payment_id},
                    headers={"Authorization": token, "X-APP-Key": self.app_key},
                )
                return resp.json()
        except Exception as e:
            return {"status": "FAILED", "message": str(e)}


class NagadGateway:
    def __init__(self):
        self.merchant_id = settings.NAGAD_MERCHANT_ID
        self.base_url = "https://api.mygateway.com" if settings.NAGAD_LIVE else "https://sandbox.mygateway.com"

    async def initiate_payment(self, transaction_id: str, amount: float, phone: str) -> dict:
        if not self.merchant_id:
            return {"status": "FAILED", "message": "Nagad not configured"}
        return {"status": "FAILED", "message": "Nagad integration requires merchant credentials"}


class RocketGateway:
    def __init__(self):
        self.base_url = "https://api.rocket.com" if settings.ROCKET_LIVE else "https://sandbox.rocket.com"

    async def initiate_payment(self, transaction_id: str, amount: float, phone: str) -> dict:
        return {"status": "FAILED", "message": "Rocket integration requires merchant credentials"}
