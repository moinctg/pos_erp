.PHONY: dev prod build-backend build-admin build-member \
        test-backend test-admin test-member test-all \
        lint lint-backend lint-admin \
        migrate upgrade downgrade \
        logs clean seed shell-backend shell-db \
        ci help

DC = docker compose
DC_FILE = -f docker/docker-compose.yml
DC_OVERRIDE = -f docker/docker-compose.override.yml
DC_PROD = -f docker/docker-compose.yml -f docker/docker-compose.prod.yml

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

# ─── Development ───────────────────────────────────────────────────────────

dev: ## Start development environment (core, admin frontend as FAST prod build by default)
	$(DC) $(DC_FILE) $(DC_OVERRIDE) -f docker/docker-compose.fast.yml up -d

dev-hot: ## Start dev WITH hot reload (next dev) - use only on machines with spare CPU/RAM
	$(DC) $(DC_FILE) $(DC_OVERRIDE) -f docker/docker-compose.hot.yml up -d

dev-full: ## Start full dev stack (adds storefront, nginx, rabbitmq, minio, ai-service)
	$(DC) $(DC_FILE) $(DC_OVERRIDE) --profile full up -d

dev-fast: ## Start dev with FAST admin frontend (prod build, no hot reload) - best for low-RAM machines
	$(DC) $(DC_FILE) $(DC_OVERRIDE) -f docker/docker-compose.fast.yml up -d

dev-logs: ## Start dev with logs attached
	$(DC) $(DC_FILE) $(DC_OVERRIDE) up

dev-build: ## Build and start dev environment
	$(DC) $(DC_FILE) $(DC_OVERRIDE) up -d --build

stop: ## Stop all containers
	$(DC) $(DC_FILE) down

restart: stop dev ## Restart all containers

# ─── Production ────────────────────────────────────────────────────────────

prod: ## Start production stack
	$(DC) $(DC_PROD) up -d

prod-build: ## Build and start production stack
	$(DC) $(DC_PROD) up -d --build

prod-stop: ## Stop production stack
	$(DC) $(DC_PROD) down

# ─── Build Individual Services ─────────────────────────────────────────────

build-backend: ## Build backend API image
	docker build -t pos-erp-backend -f backend-api/Dockerfile backend-api/

build-admin: ## Build admin frontend image
	docker build -t pos-erp-admin -f frontend-admin/Dockerfile frontend-admin/

build-member: ## Build member storefront image
	docker build -t pos-erp-member -f docker/Dockerfile.storefront .

# ─── Testing ───────────────────────────────────────────────────────────────

test-backend: ## Run backend unit tests
	cd backend-api && python -m pytest tests/unit/ -v --noconftest

test-backend-all: ## Run all backend tests (requires Docker DB)
	cd backend-api && python -m pytest tests/ -v

test-admin: ## Run frontend-admin tests
	cd frontend-admin && pnpm test

test-member: ## Run frontend-member tests
	cd frontend-member && npm test

test-all: test-backend test-admin test-member ## Run all tests

test-admin-watch: ## Run admin tests in watch mode
	cd frontend-admin && pnpm test:watch

test-member-watch: ## Run member tests in watch mode
	cd frontend-member && npm test:watch

test-e2e: ## Run Playwright E2E tests
	cd frontend-admin && npx playwright test

# ─── Linting ───────────────────────────────────────────────────────────────

lint-backend: ## Lint backend Python
	cd backend-api && flake8 app/ --max-line-length=120 --exclude=__pycache__

lint-admin: ## Lint frontend-admin
	cd frontend-admin && pnpm lint

lint: lint-backend lint-admin ## Lint all code

# ─── Database ──────────────────────────────────────────────────────────────

migrate: ## Run Alembic migrations
	cd backend-api && alembic upgrade head

upgrade: migrate ## Alias for migrate

downgrade: ## Rollback last migration
	cd backend-api && alembic downgrade -1

revision: ## Create new migration revision
	cd backend-api && read -p "Migration message: " msg && alembic revision --autogenerate -m "$$msg"

seed: ## Seed database with initial data
	cd backend-api && python scripts/init_and_seed.py

reset-db: ## Drop and recreate database
	$(DC) $(DC_FILE) stop backend-api
	$(DC) $(DC_FILE) exec postgres psql -U pos_erp_user -d pos_erp -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
	$(MAKE) migrate
	$(MAKE) seed

# ─── Shell Access ──────────────────────────────────────────────────────────

shell-backend: ## Open shell in backend container
	$(DC) $(DC_FILE) exec backend-api /bin/bash

shell-db: ## Open psql shell
	$(DC) $(DC_FILE) exec postgres psql -U pos_erp_user -d pos_erp

shell-redis: ## Open redis-cli
	$(DC) $(DC_FILE) exec redis redis-cli -p 6379

# ─── Logs ──────────────────────────────────────────────────────────────────

logs-backend: ## Tail backend logs
	$(DC) $(DC_FILE) logs -f backend-api

logs-admin: ## Tail admin frontend logs
	$(DC) $(DC_FILE) logs -f frontend-admin

logs: ## Tail all logs
	$(DC) $(DC_FILE) logs -f

# ─── Housekeeping ──────────────────────────────────────────────────────────

clean: ## Remove all containers, volumes, and images
	$(DC) $(DC_FILE) down -v --remove-orphans
	docker system prune -af --volumes

prune: ## Clean up unused Docker resources
	docker system prune -af --filter "until=72h"

ps: ## List running containers
	$(DC) $(DC_FILE) ps

images: ## List built images
	docker images pos-erp-*

# ─── CI Simulation ─────────────────────────────────────────────────────────

ci: lint test-all ## Simulate CI pipeline locally

ci-full: ## Simulate full CI with build
	$(MAKE) lint
	$(MAKE) test-all
	$(MAKE) build-backend
	$(MAKE) build-admin
