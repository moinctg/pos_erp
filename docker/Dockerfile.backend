FROM python:3.12-slim

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq-dev gcc postgresql-client && \
    rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["sh", "-c", "until pg_isready -h postgres -p 5432 -U pos_erp_user; do sleep 2; done && python scripts/seed_admin.py && python scripts/seed_company_accounts.py && python scripts/seed_master_data.py && python scripts/seed_bd_products.py && uvicorn app.main:app --host 0.0.0.0 --port 8000"]