# MUMA Play - Next.js Frontend

Django 백엔드에 연결되는 Next.js 프론트엔드입니다.

## 기술 스택

- **Next.js 14** (App Router)
- **TypeScript**
- **Tailwind CSS** (커스텀 MUMA 테마)
- **Zustand** (상태 관리 - Auth, Player, UI)
- **Axios** (API 통신 + JWT 자동 갱신)
- **WebSocket** (DM 실시간, 라디오 채팅, 알림)
- **Lucide React** (아이콘)

## 빠른 시작

```bash
# 1. 의존성 설치
npm install

# 2. 환경변수 설정
cp .env.local.example .env.local
# .env.local 에서 API_URL, WS_URL 확인

# 3. 개발 서버 실행
npm run dev
# http://localhost:3000
```

백엔드가 실행 중이어야 합니다:
```bash
cd ../muma_backend
docker compose up -d
# API: http://localhost:8000
# WebSocket: ws://localhost:8001
```

## 프로젝트 구조

```
src/
├── app/
│   ├── layout.tsx          # Root layout (메타데이터, 폰트)
│   └── page.tsx            # 메인 페이지 (Auth guard + 라우팅)
├── components/
│   ├── shared.tsx          # Avatar, TrackCard, NavItem, PlayerBar
│   ├── Sidebar.tsx         # 사이드바 내비게이션
│   ├── LoginPage.tsx       # 로그인/회원가입
│   ├── FeedPage.tsx        # 홈 피드 (포스트 CRUD)
│   ├── DMPage.tsx          # DM (WebSocket 실시간)
│   ├── RadioPage.tsx       # 라디오 (WebSocket 채팅)
│   └── Pages.tsx           # 탐색, 라이브러리, 프로필
├── hooks/
│   └── index.ts            # useFeed, useDM, useRadio, useNotifications
├── lib/
│   ├── api.ts              # Axios + WebSocket factory + 모든 API 함수
│   └── store.ts            # Zustand stores (Auth, Player, UI)
├── types/
│   └── index.ts            # TypeScript 타입 (Django 모델 대응)
└── styles/
    └── globals.css         # Tailwind + Pretendard 폰트
```

## 백엔드 API 연결 구조

| 프론트 컴포넌트 | 백엔드 API | 실시간 |
|----------------|-----------|--------|
| LoginPage | `POST /api/auth/token/` | - |
| FeedPage | `GET /api/social/feed/`, `POST /api/social/posts/` | - |
| DMPage | `GET /api/social/dm/`, WebSocket | `ws/dm/<id>/` |
| RadioPage | `GET /api/radio/live/`, WebSocket | `ws/radio/<id>/` |
| ExplorePage | `GET /api/music/tracks/` | - |
| LibraryPage | `GET /api/music/playlists/`, `GET /api/music/tracks/liked/` | - |
| ProfilePage | `GET /api/accounts/me/`, `POST /api/social/follow/` | - |
| PlayerBar | `POST /api/music/tracks/<id>/play/` | - |

## 주요 기능

### 인증
- JWT 기반 로그인/회원가입
- Zustand persist로 토큰 로컬 저장
- Axios interceptor로 자동 토큰 갱신 (401 시 refresh)

### 실시간 통신
- **DM**: WebSocket으로 메시지 송수신, 타이핑 표시, 읽음 확인
- **라디오 채팅**: WebSocket으로 실시간 채팅, 트랙 변경 알림, 청취자 입장/퇴장
- **알림**: WebSocket으로 실시간 알림 수신

### 음악 플레이어
- 전역 하단 플레이어 (모든 페이지에서 유지)
- 재생/일시정지, 다음/이전 곡
- 프로그레스 바 애니메이션
- 창작 방식 배지 (수동/AI/유명곡)
