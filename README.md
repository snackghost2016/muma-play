# 🎵 MUMA Play

음악 창작 · 배포 · 감상 통합 플랫폼 **무마(MUMA)**의 감상 플랫폼입니다.

## 구조

```
muma-play/
├── backend/          # Django REST API + WebSocket
│   ├── config/       # Settings, URLs, ASGI
│   └── muma_play/
│       ├── accounts/ # 사용자, 인증, 프로필
│       ├── social/   # DM, 피드, 팔로우, 알림
│       ├── music/    # 트랙, 플레이리스트, 재생기록
│       └── radio/    # 라디오 방송, 채팅
├── frontend/         # Next.js 14 (App Router)
│   └── src/
│       ├── app/       # 페이지 라우팅
│       ├── components/ # UI 컴포넌트
│       ├── hooks/     # 커스텀 훅 (useFeed, useDM, useRadio)
│       ├── lib/       # API 클라이언트, 상태관리 (Zustand)
│       └── types/     # TypeScript 타입
├── docker-compose.yml # 한 명령으로 전체 실행
└── Makefile           # 편의 명령어
```

## 빠른 시작

### Docker (권장)

```bash
make up
```

끝입니다. 아래 주소로 접속하세요:

| 서비스 | 주소 |
|--------|------|
| 프론트엔드 | http://localhost:3000 |
| API | http://localhost:8000 |
| WebSocket | ws://localhost:8001 |
| Django Admin | http://localhost:8000/admin/ |

관리자 계정 생성:
```bash
make createsuperuser
```

### 로컬 개발 (Docker 없이)

```bash
# 터미널 1: PostgreSQL + Redis 필요
cd backend
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver

# 터미널 2: WebSocket
cd backend
daphne -p 8001 config.asgi:application

# 터미널 3: 프론트엔드
cd frontend
npm install
cp .env.local.example .env.local
npm run dev
```

## 주요 명령어

```bash
make up              # 전체 시스템 실행
make down            # 전체 중지
make logs            # 전체 로그
make logs-api        # API 로그만
make logs-web        # 프론트 로그만
make migrate         # DB 마이그레이션
make createsuperuser # 관리자 계정
make resetdb         # DB 초기화
make api-shell       # Django 셸
```

## 기술 스택

| 레이어 | 기술 |
|--------|------|
| Frontend | Next.js 14, TypeScript, Tailwind CSS, Zustand |
| Backend API | Django 5.1, DRF, Simple JWT |
| Realtime | Django Channels, Daphne, WebSocket |
| Database | PostgreSQL 16 |
| Cache/PubSub | Redis 7 |
| Container | Docker Compose |

## 기능 목록

### 소셜 (우선순위 순)
1. **DM** - WebSocket 실시간 1:1 메시지, 음악 공유, 읽음 확인, 타이핑 표시
2. **포스트/피드** - 팔로우 기반 타임라인, 곡/라디오 첨부, 좋아요/댓글
3. **라디오 채팅** - 방송 중 실시간 채팅, 입장/퇴장 알림, 곡 요청
4. **팔로우** - 팔로우/언팔로우, 팔로워/팔로잉 목록

### 음악
- 트랙 스트리밍 (수동/AI/유명곡 구분 표시)
- 플레이리스트 CRUD
- 검색/필터 (장르, 창작방식)
- 재생 기록, 좋아요 라이브러리

### 라디오
- 플레이리스트 기반 방송 개설/종료
- 다수 청취자 동시 접속
- 재생 동기화
- 곡 요청/투표

### 무마 연동
- 창작곡 메타데이터 동기화
- 수동/AI 창작 방식 구분
- 퍼블리셔 정보 연동
