# MUMA Play - Django Backend

음악 감상 + 소셜 기능 통합 플랫폼의 백엔드 시스템입니다.

## 기술 스택

- **Django 5.1** + Django REST Framework
- **Channels (Daphne)** - WebSocket (DM 실시간, 라디오 채팅)
- **PostgreSQL 16** - 메인 데이터베이스
- **Redis 7** - 캐시, 세션, Channel Layer (PubSub)
- **JWT** - 인증 (Simple JWT)

## 빠른 시작

### Docker (권장)

```bash
docker compose up -d
# API: http://localhost:8000
# WebSocket: ws://localhost:8001
```

### 로컬 설치

```bash
# 1. 가상환경
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# 2. 의존성 설치
pip install -r requirements.txt

# 3. PostgreSQL, Redis 실행 후 환경변수 설정
export DB_NAME=muma_play DB_USER=muma DB_PASSWORD=muma_secret
export REDIS_URL=redis://localhost:6379/0

# 4. 마이그레이션 & 실행
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver

# 5. WebSocket 서버 (별도 터미널)
daphne -p 8001 config.asgi:application
```

---

## 프로젝트 구조

```
muma_backend/
├── config/                # Django 설정
│   ├── settings.py        # 메인 설정 (DB, Redis, JWT, CORS)
│   ├── urls.py            # 루트 URL
│   ├── asgi.py            # WebSocket 라우팅
│   └── wsgi.py
├── muma_play/
│   ├── core/              # 공통 base 모델
│   ├── accounts/          # 사용자 계정, 프로필
│   ├── social/            # DM, 피드, 팔로우, 알림, 차단
│   ├── music/             # 트랙, 플레이리스트, 재생 기록
│   └── radio/             # 라디오 방송, 채팅, 곡 요청
├── docker-compose.yml
├── Dockerfile
├── requirements.txt
└── manage.py
```

---

## API 엔드포인트

### 인증

| Method | Endpoint | 설명 |
|--------|----------|------|
| POST | `/api/auth/token/` | JWT 토큰 발급 (로그인) |
| POST | `/api/auth/token/refresh/` | 토큰 갱신 |

모든 API 요청 헤더: `Authorization: Bearer <access_token>`

### 계정 (`/api/accounts/`)

| Method | Endpoint | 설명 |
|--------|----------|------|
| POST | `register/` | 회원가입 |
| GET/PATCH | `me/` | 내 프로필 조회/수정 |
| GET | `users/<id>/` | 사용자 프로필 조회 |
| GET | `search/?q=keyword` | 사용자 검색 |

### 소셜 (`/api/social/`)

**피드 & 포스트**

| Method | Endpoint | 설명 |
|--------|----------|------|
| GET | `feed/` | 팔로우 기반 타임라인 |
| POST | `posts/` | 포스트 작성 (곡/라디오 첨부 가능) |
| GET/DELETE | `posts/<id>/` | 포스트 상세/삭제 |
| POST/DELETE | `posts/<id>/like/` | 좋아요 토글 |
| GET/POST | `posts/<id>/comments/` | 댓글 목록/작성 |

**팔로우**

| Method | Endpoint | 설명 |
|--------|----------|------|
| POST/DELETE | `follow/<user_id>/` | 팔로우/언팔로우 토글 |
| GET | `users/<id>/followers/` | 팔로워 목록 |
| GET | `users/<id>/following/` | 팔로잉 목록 |

**DM (다이렉트 메시지)**

| Method | Endpoint | 설명 |
|--------|----------|------|
| GET | `dm/` | 대화 목록 (읽지 않은 수 포함) |
| POST | `dm/start/` | 대화 시작 `{"user_id": "..."}` |
| GET | `dm/<conv_id>/messages/` | 메시지 목록 (자동 읽음 처리) |
| POST | `dm/<conv_id>/send/` | 메시지 전송 (곡 공유 가능) |

**알림 & 차단**

| Method | Endpoint | 설명 |
|--------|----------|------|
| GET | `notifications/` | 알림 목록 |
| POST | `notifications/read/` | 전체 읽음 처리 |
| POST/DELETE | `block/<user_id>/` | 차단/해제 토글 |

### 음악 (`/api/music/`)

**트랙**

| Method | Endpoint | 설명 |
|--------|----------|------|
| GET | `tracks/` | 곡 목록 (필터: `creation_type`, `genre`, 검색) |
| GET | `tracks/popular/` | 인기곡 Top 50 |
| GET | `tracks/liked/` | 좋아요한 곡 |
| GET | `tracks/<id>/` | 곡 상세 |
| POST | `tracks/<id>/like/` | 곡 좋아요 토글 |
| POST | `tracks/<id>/play/` | 재생 기록 `{"duration": 180}` |

**플레이리스트**

| Method | Endpoint | 설명 |
|--------|----------|------|
| GET/POST | `playlists/` | 플레이리스트 목록/생성 |
| GET/PATCH/DELETE | `playlists/<id>/` | 상세 (곡 목록 포함) |
| POST | `playlists/<id>/add/` | 곡 추가 `{"track_id": "..."}` |
| DELETE | `playlists/<id>/entries/<entry_id>/` | 곡 제거 |

**기록**

| Method | Endpoint | 설명 |
|--------|----------|------|
| GET | `history/` | 재생 기록 (최근 100건) |

### 라디오 (`/api/radio/`)

**방송**

| Method | Endpoint | 설명 |
|--------|----------|------|
| GET | `live/` | 현재 방송 중인 라디오 목록 |
| POST | `stations/` | 방송 개설 |
| GET | `stations/<id>/` | 방송 상세 |
| POST | `stations/<id>/start/` | 방송 시작 (DJ 전용, 최소 3곡) |
| POST | `stations/<id>/end/` | 방송 종료 (DJ 전용) |
| POST | `stations/<id>/next/` | 다음 곡 (DJ 전용) |

**청취**

| Method | Endpoint | 설명 |
|--------|----------|------|
| POST | `stations/<id>/join/` | 방송 참여 |
| POST | `stations/<id>/leave/` | 방송 퇴장 |
| GET | `stations/<id>/chat/` | 채팅 기록 (최근 200건) |

**곡 요청**

| Method | Endpoint | 설명 |
|--------|----------|------|
| GET/POST | `stations/<id>/requests/` | 곡 요청 목록/추가 |
| POST | `stations/<id>/requests/<req_id>/vote/` | 투표 |

---

## WebSocket 엔드포인트

### DM 실시간 (`ws://host:8001/ws/dm/<conversation_id>/`)

```javascript
// 클라이언트 → 서버
{"type": "message", "content": "안녕!", "shared_track_id": null}
{"type": "typing", "is_typing": true}
{"type": "read"}

// 서버 → 클라이언트
{"type": "message", "data": {"id": "...", "sender": {...}, "content": "...", ...}}
{"type": "typing", "user_id": "...", "nickname": "수연", "is_typing": true}
{"type": "read", "user_id": "..."}
{"type": "status", "user_id": "...", "is_online": true}
```

### 라디오 채팅 (`ws://host:8001/ws/radio/<station_id>/`)

```javascript
// 클라이언트 → 서버
{"type": "chat", "content": "이 곡 좋다!"}
{"type": "sync_request"}

// 서버 → 클라이언트
{"type": "chat", "data": {"nickname": "수연", "content": "...", ...}}
{"type": "track_changed", "track": {"title": "...", ...}, "index": 2}
{"type": "sync", "track_id": "...", "position": 45, "index": 2}
{"type": "listener_joined", "nickname": "다은", "listener_count": 43}
{"type": "broadcast_ended", "station_id": "..."}
```

---

## 데이터 모델 관계

```
User ──┬── Post ──── PostLike
       │         └── Comment
       ├── Follow (follower ↔ following)
       ├── Conversation ── DirectMessage
       ├── Notification
       ├── Block
       ├── Track ──── TrackLike
       │         └── PlayHistory
       ├── Playlist ── PlaylistEntry ── Track
       └── RadioStation ──┬── RadioListener
                          ├── RadioChatMessage
                          └── SongRequest
```

---

## 무마(MUMA) API 연동

`settings.py`에서 `MUMA_API_BASE_URL`과 `MUMA_API_KEY`를 설정하면
무마 플랫폼의 창작곡 메타데이터, 오디오 스트림 URL, 퍼블리셔 정보를
Track 모델로 자동 동기화할 수 있습니다.

Track 모델의 `creation_type` 필드로 수동/AI/유명곡을 구분합니다:
- `manual` - 직접 작사·작곡
- `ai` - AI 작곡
- `famous` - 기존 유명곡
