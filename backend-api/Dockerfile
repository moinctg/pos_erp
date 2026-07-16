FROM python:3.12-slim-bookworm

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    postgresql-client && \
    rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir --retries 5 --default-timeout=60 -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["sh", "-c", "until pg_isready -h postgres -p 5432 -U pos_erp_user; do sleep 2; done && python scripts/init_and_seed.py && uvicorn app.main:app --host 0.0.0.0 --port 8000"]