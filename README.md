# GSM Forms 클라이언트

광주소프트웨어마이스터고 설문·신청 폼 서비스의 프론트엔드입니다. 서버는 [gsm-froms-server](https://github.com/gsm-forms/gsm-froms-server)(NestJS)입니다.

## 스택

Next.js 16(App Router), TypeScript, pnpm, Tailwind CSS 4, Radix UI, TanStack Query, react-hook-form + zod, dnd-kit

## 실행

```bash
pnpm install
cp .env.example .env.local   # API_URL (기본 http://localhost:4000)
pnpm dev                     # http://localhost:3000
```

`/api/*` 요청은 Next가 서버(`API_URL`)로 넘깁니다. 브라우저에서는 같은 출처라 세션 쿠키와 CSRF 토큰이 그대로 동작합니다.

서버를 같이 띄울 때는 서버 `.env`를 이렇게 맞춰야 합니다.

```env
PORT=4000
FRONTEND_URL=http://localhost:3000
DATAGSM_REDIRECT_URI=http://localhost:3000/api/v1/auth/callback   # DataGSM에 등록한 값과 같아야 함
```

```bash
pnpm lint
pnpm exec tsc --noEmit
pnpm build
```

`/dev`는 공통 컴포넌트를 모아 본 페이지입니다. 개발 서버에서만 열립니다.

## 화면

| 경로 | 내용 |
|---|---|
| `/login` | DataGSM 로그인 |
| `/` | 내 폼 목록, 새 폼 만들기, 알림 |
| `/forms/[id]` | 편집기 (질문, 섹션, 분기 규칙) |
| `/forms/[id]/settings` | 게시 설정, 게시 기록, 삭제 |
| `/forms/[id]/preview` | 응답 화면 미리보기 (제출 안 함) |
| `/forms/[id]/respond` | 응답 화면 (공유 링크가 가리키는 곳) |
| `/forms/[id]/results` | 요약, 개별 응답, 제출 현황 |

## 서버에 아직 없는 API

아래 화면은 서버 API가 없어서 **프론트가 계약을 가정**해 만들었습니다. 가정은 파일 하나에 모여 있으니 서버가 정해지면 그 파일만 고치면 됩니다. 서버에서는 이 화면들이 오류 문구를 보여 줍니다.

| 화면 | 가정한 API가 있는 파일 |
|---|---|
| 응답 화면 | `src/lib/respond.ts` |
| 결과, 제출 현황, 미제출 알림 | `src/lib/results.ts` |
| 알림 팝오버 | `src/lib/notifications.ts` |

서버에 없어서 화면 자체를 만들지 않은 것: 공동작업자 초대·권한, 폼 복제, 템플릿, 내가 응답한 폼 목록(홈의 "참여한 폼" 탭), Discord 연동.

## 구조

```text
src/app/            라우트 ((app) 그룹은 로그인이 필요한 화면)
src/components/     공통 컴포넌트 (ui/는 Radix 기반 기본 요소)
src/lib/api.ts      서버 API 클라이언트 (응답 envelope, CSRF, 401 처리)
src/lib/editor.ts   폼 편집 상태. 쓰기를 If-Match(ETag) 큐로 직렬화
src/lib/answers.ts  응답 값 모양, 검증, 분기 규칙 계산
```

서버 규약: 모든 경로는 `/api/v1`, 성공은 `{ data, meta }`, 실패는 `{ error: { code, message, details } }`, 쓰기 요청은 `X-CSRF-Token`(`__Host-csrf` 쿠키 값), 폼 수정은 `If-Match`(ETag)입니다.

디자인 토큰은 `src/app/globals.css`(Figma Style Guide)에 있습니다.
