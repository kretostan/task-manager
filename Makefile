.PHONY: dev-up dev-start dev-stop dev-down prod-up prod-start prod-stop prod-down

IMAGE_SHA ?= test-001
DEV_COMPOSE = podman compose -p task-manager-dev -f containers/compose.dev.yaml
PROD_COMPOSE = IMAGE_SHA=$(IMAGE_SHA) podman compose -p task-manager-prod -f containers/compose.yaml

dev-up:
	$(DEV_COMPOSE) up --build -d

dev-start:
	$(DEV_COMPOSE) start

dev-stop:
	$(DEV_COMPOSE) stop

dev-down:
	$(DEV_COMPOSE) down

prod-up:
	podman build -f containers/Dockerfile -t ghcr.io/kretostan/task-manager:$(IMAGE_SHA) .
	$(PROD_COMPOSE) up -d

prod-start:
	$(PROD_COMPOSE) start

prod-stop:
	$(PROD_COMPOSE) stop

prod-down:
	$(PROD_COMPOSE) down
