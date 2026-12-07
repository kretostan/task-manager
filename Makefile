.PHONY: dev-up dev-start dev-stop dev-down

DEV_COMPOSE = podman compose -p task-manager-dev -f containers/compose.dev.yaml
PROD_COMPOSE = podman compose -p task-manager-prod -f containers/compose.yaml

dev-up:
	$(DEV_COMPOSE) up --build -d

dev-start:
	$(DEV_COMPOSE) start

dev-stop:
	$(DEV_COMPOSE) stop

dev-down:
	$(DEV_COMPOSE) down

prod-up:
	$(PROD_COMPOSE) up -d

prod-start:
	$(PROD_COMPOSE) start

prod-stop:
	$(PROD_COMPOSE) stop

prod-down:
	$(PROD_COMPOSE) down
