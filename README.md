# 📍 MeetPoint

친구와 공평한 약속 장소를 찾아주는 웹 서비스입니다.

채팅, 위치 공유, 중간 지점 계산, 주변 장소 추천을 하나의 화면에서 해결합니다.

---

## 🚀 로컬 실행 방법

### 1단계: 의존성 설치

```bash
npm install
```

### 2단계: Supabase 설정

1. [supabase.com](https://supabase.com) 에서 계정 생성 및 새 프로젝트 생성
2. 프로젝트 생성 후 **SQL Editor** 에서 아래 SQL 실행:

```sql
-- ===== MeetPoint 데이터베이스 스키마 =====

-- 사용자 테이블
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  nickname text unique not null,
  lat double precision,
  lng double precision,
  location_updated_at timestamptz,
  created_at timestamptz default now()
);

-- 친구 관계 테이블
create table if not exists friends (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  friend_id uuid references users(id) on delete cascade,
  created_at timestamptz default now(),
  unique(user_id, friend_id)
);

-- 메시지 테이블
create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid references users(id) on delete cascade,
  receiver_id uuid references users(id) on delete cascade,
  content text not null,
  created_at timestamptz default now()
);

-- 추천 결과 테이블
create table if not exists recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  friend_id uuid references users(id) on delete cascade,
  midpoint_lat double precision,
  midpoint_lng double precision,
  place_name text,
  place_lat double precision,
  place_lng double precision,
  category text,
  score double precision,
  created_at timestamptz default now()
);

-- RLS 정책 (anon key로 CRUD 허용)
alter table users enable row level security;
alter table friends enable row level security;
alter table messages enable row level security;
alter table recommendations enable row level security;

create policy "anon_all_users" on users for all using (true) with check (true);
create policy "anon_all_friends" on friends for all using (true) with check (true);
create policy "anon_all_messages" on messages for all using (true) with check (true);
create policy "anon_all_recommendations" on recommendations for all using (true) with check (true);
```

3. **Settings > API** 에서 `Project URL`과 `anon public` 키 복사

### 3단계: Kakao API 설정

1. [developers.kakao.com](https://developers.kakao.com) 에서 계정 생성
2. **내 애플리케이션 > 애플리케이션 추가**
3. 앱 생성 후 **앱 설정 > 플랫폼 > Web** 에 `http://localhost:3000` 등록
4. **앱 키** 에서 `JavaScript 키`와 `REST API 키` 복사

> ⚠️ **중요**: Kakao Map은 등록된 도메인에서만 동작합니다. localhost:3000을 반드시 등록하세요!

### 4단계: 환경 변수 설정

```bash
cp .env.example .env.local
```

`.env.local` 파일을 열어서 값 입력:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
NEXT_PUBLIC_KAKAO_MAP_KEY=카카오_자바스크립트_키
KAKAO_REST_API_KEY=카카오_REST_API_키
```

### 5단계: 개발 서버 실행

```bash
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000) 접속

---

## 📁 프로젝트 구조

```
meetpoint/
├── app/
│   ├── layout.tsx              # 루트 레이아웃 (Kakao SDK 로드)
│   ├── page.tsx                # 로그인 페이지 (닉네임 입력)
│   ├── globals.css             # 전역 스타일
│   ├── (main)/
│   │   ├── layout.tsx          # 메인 레이아웃 (하단 내비게이션)
│   │   ├── dashboard/
│   │   │   └── page.tsx        # 지도 대시보드
│   │   ├── friends/
│   │   │   └── page.tsx        # 친구 목록/추가
│   │   ├── chat/[friendId]/
│   │   │   └── page.tsx        # 채팅
│   │   └── recommend/[friendId]/
│   │       └── page.tsx        # 장소 추천
│   └── api/
│       ├── users/route.ts      # 사용자 API
│       ├── friends/route.ts    # 친구 API
│       ├── messages/route.ts   # 메시지 API
│       ├── location/route.ts   # 위치 공유 API
│       └── recommend/route.ts  # 장소 추천 API
├── components/
│   └── KakaoMap.tsx            # 카카오맵 컴포넌트
├── lib/
│   ├── supabase.ts             # Supabase 클라이언트
│   ├── haversine.ts            # 거리/중심점 계산
│   └── recommend.ts            # 추천 점수 로직
├── hooks/
│   └── useCurrentUser.ts       # 현재 유저 훅
├── types/
│   └── index.ts                # TypeScript 타입 정의
├── .env.example                # 환경 변수 예시
└── README.md
```

---

## 🧠 추천 점수 알고리즘

```
score = 평균 이동거리 + 거리 편차 × 가중치(1)
```

| 항목 | 의미 |
|------|------|
| 평균 이동거리 | 전체적으로 가까운 장소인지 판단 |
| 거리 편차 | 두 사람에게 공평한지 판단 |
| 가중치 = 1 | 공평성과 거리를 동일 비중으로 반영 |

score가 낮을수록 더 좋은 추천 장소입니다.

거리 계산에는 **Haversine 공식**을 사용합니다.

---

## 🛠️ 기술 스택

| 영역 | 기술 |
|------|------|
| Frontend | Next.js 15 + React 19 |
| Styling | Tailwind CSS v4 |
| Backend | Next.js API Route |
| Database | Supabase (PostgreSQL) |
| Map | Kakao Map API |
| 장소 검색 | Kakao Local API |
| 협업 | GitHub + Jira |

---

## ⚠️ Kakao API 키 없을 때

`KAKAO_REST_API_KEY` 환경 변수가 없으면 장소 추천 시 **mock 데이터**로 동작합니다.
지도는 `NEXT_PUBLIC_KAKAO_MAP_KEY` 없이는 표시되지 않습니다.
