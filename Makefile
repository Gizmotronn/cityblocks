SHELL := /bin/bash

FRONTEND_PORT ?= 8083
BACKEND_SERVICE ?= app
LAN_IP ?=

RUN_DIR := .make
FRONTEND_PID := $(RUN_DIR)/frontend.pid
FRONTEND_LOG := $(RUN_DIR)/frontend.log

.PHONY: help install start stop status logs \
	frontend-start frontend-stop frontend-restart frontend-status frontend-logs frontend-web \
	backend-start backend-stop backend-restart backend-status backend-logs \
	test typecheck demo docker-build clean

help:
	@printf "CityBlocks commands\n"
	@printf "\n"
	@printf "  make install          Install npm dependencies\n"
	@printf "  make start            Start frontend + compose service\n"
	@printf "  make stop             Stop frontend + compose service\n"
	@printf "  make status           Show frontend + compose status\n"
	@printf "  make logs             Tail host frontend logs\n"
	@printf "\n"
	@printf "Frontend (host Expo)\n"
	@printf "  make frontend-start   Start Expo on FRONTEND_PORT=%s\n" "$(FRONTEND_PORT)"
	@printf "  make frontend-stop    Stop host Expo process\n"
	@printf "  make frontend-web     Start Expo web in the foreground\n"
	@printf "\n"
	@printf "Backend / service layer (Docker Compose)\n"
	@printf "  make backend-start    docker compose up -d --build %s\n" "$(BACKEND_SERVICE)"
	@printf "  make backend-stop     docker compose stop %s\n" "$(BACKEND_SERVICE)"
	@printf "  make backend-logs     Tail compose logs\n"
	@printf "\n"
	@printf "Overrides: FRONTEND_PORT=8083 BACKEND_SERVICE=app LAN_IP=192.168.1.23\n"

install:
	npm install

start: backend-start frontend-start

stop: frontend-stop backend-stop

status: frontend-status backend-status

logs:
	@$(MAKE) frontend-logs

frontend-start:
	@mkdir -p "$(RUN_DIR)"
	@if [ -f "$(FRONTEND_PID)" ] && kill -0 "$$(cat "$(FRONTEND_PID)")" 2>/dev/null; then \
		printf "Frontend already running (pid %s)\n" "$$(cat "$(FRONTEND_PID)")"; \
	else \
		printf "Starting Expo frontend on http://localhost:%s\n" "$(FRONTEND_PORT)"; \
		EXPO_PACKAGER_PROXY_URL="$(if $(LAN_IP),http://$(LAN_IP):$(FRONTEND_PORT),)" \
			nohup npm start -- --port "$(FRONTEND_PORT)" > "$(FRONTEND_LOG)" 2>&1 & \
		echo $$! > "$(FRONTEND_PID)"; \
		printf "Frontend pid %s, log %s\n" "$$(cat "$(FRONTEND_PID)")" "$(FRONTEND_LOG)"; \
	fi

frontend-stop:
	@if [ -f "$(FRONTEND_PID)" ]; then \
		pid="$$(cat "$(FRONTEND_PID)")"; \
		if kill -0 "$$pid" 2>/dev/null; then \
			printf "Stopping frontend pid %s\n" "$$pid"; \
			kill "$$pid"; \
		else \
			printf "Frontend pid %s is not running\n" "$$pid"; \
		fi; \
		rm -f "$(FRONTEND_PID)"; \
	else \
		printf "Frontend is not running\n"; \
	fi

frontend-restart: frontend-stop frontend-start

frontend-status:
	@if [ -f "$(FRONTEND_PID)" ] && kill -0 "$$(cat "$(FRONTEND_PID)")" 2>/dev/null; then \
		printf "Frontend running (pid %s) on http://localhost:%s\n" "$$(cat "$(FRONTEND_PID)")" "$(FRONTEND_PORT)"; \
	else \
		printf "Frontend not running\n"; \
	fi

frontend-logs:
	@mkdir -p "$(RUN_DIR)"
	@touch "$(FRONTEND_LOG)"
	tail -f "$(FRONTEND_LOG)"

frontend-web:
	npm run web -- --port "$(FRONTEND_PORT)"

backend-start:
	EXPO_PACKAGER_PROXY_URL="$(if $(LAN_IP),http://$(LAN_IP):8081,)" docker compose up -d --build "$(BACKEND_SERVICE)"

backend-stop:
	docker compose stop "$(BACKEND_SERVICE)"

backend-restart: backend-stop backend-start

backend-status:
	docker compose ps

backend-logs:
	docker compose logs -f "$(BACKEND_SERVICE)"

docker-build:
	docker compose build "$(BACKEND_SERVICE)"

test:
	npm test

typecheck:
	npm run typecheck

demo:
	npm run demo

clean:
	rm -rf "$(RUN_DIR)" out
