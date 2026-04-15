.PHONY: up down logs api-shell web-shell migrate createsuperuser

# 전체 시스템 실행
up:
	docker compose up -d
	@echo ""
	@echo "  🎵 MUMA Play 실행 완료"
	@echo "  ─────────────────────────"
	@echo "  Frontend:  http://localhost:3000"
	@echo "  API:       http://localhost:8000"
	@echo "  WebSocket: ws://localhost:8001"
	@echo "  Admin:     http://localhost:8000/admin/"
	@echo ""

# 전체 중지
down:
	docker compose down

# 로그 확인
logs:
	docker compose logs -f

logs-api:
	docker compose logs -f api

logs-web:
	docker compose logs -f web

# 백엔드 셸 접속
api-shell:
	docker compose exec api python manage.py shell

# 프론트 셸 접속
web-shell:
	docker compose exec web sh

# DB 마이그레이션
migrate:
	docker compose exec api python manage.py migrate

# 관리자 계정 생성
createsuperuser:
	docker compose exec api python manage.py createsuperuser

# DB 초기화
resetdb:
	docker compose down -v
	docker compose up -d
	@echo "DB 초기화 완료. 'make createsuperuser'로 관리자 계정을 만드세요."
