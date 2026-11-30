# Felix Siu Admin System

Admin system for managing resume content, including About Me, Core Skills, Working Experience, Education, Contact, Projects, and PDF export.

## Tech Stack

- Next.js 16 (App Router)
- React 19 + TypeScript
- Ant Design 6 + Tailwind CSS 4
- React Query + Axios
- Zustand (auth user persistence)

## Prerequisites

- Node.js 20+
- npm 10+

## Environment Variables

Create `.env.development` for local development:

```bash
NEXT_PUBLIC_API_BASE_URL=http://localhost:8080
```

The frontend API base URL is resolved as:

```text
${NEXT_PUBLIC_API_BASE_URL}/api/v1
```

## Install

```bash
npm install
```

## Run

```bash
npm run dev
```

Open: [http://localhost:3000](http://localhost:3000)

## Build & Lint

```bash
npm run lint
npm run build
```

## Tests

```bash
npm run test
```

## Main Routes

- `/login`: login, captcha, register modal
- `/forgot-password`: request a reset link with registration email + captcha; prompt is `BaseVo.message`; cooldown seconds come from `data.cd` on both HTTP 200 and HTTP 4xx (`data === null` is a captcha error: refresh captcha, no countdown)
- `/reset-password`: email link `?token=`; validates the token on entry, then shows the new-password form
- `/verify-email`: email link `?token=` confirms the address
- `/overview/account`: email, password, and delete account. Delete stays in one dialog. `Send verification code` calls `GET /auth/delete-token`, then `Permanently delete` calls `DELETE /account` with `{ code }`. Cancel or close does not delete the account. After a successful send, a non-empty `CoolDownVo.email` is appended to the backend `message` in bold. The account email section still shows the full address from `GET /account/email`.
- `/overview/aboutme`
- `/overview/coreskills`
- `/overview/workingexperience`
- `/overview/education`
- `/overview/contact`: contact fields and avatar. The preview image source is `data.url` from `GET /api/v1/myInfo/avatar`.
- `/overview/projects`: project list (drag reorder; grouping disables reorder)
- `/overview/projects/new`: create project, including the cover crop control
- `/overview/projects/[slug]`: edit project (slug is editable), including the same cover control. The edit page shows a placeholder until project detail includes a cover URL.
- `/overview/export-pdf`

## API responses

- HTTP 2xx is success. The body is `BaseVo` (`isSuccess`, `code`, `message`, `data`). The Axios success interceptor returns `response.data` and does not reshape it.
- Every other error is HTTP 4xx. The body is also `BaseVo`, carried on `error.response.data`. The client reads `message`, and `data` when it is present. Success and error copy shown in the UI come from that `message`.
- HTTP 401 and 403 are not turned into page-level business results. The interceptor calls `handleUnauthorized()`, which redirects to `/login`. A business API 401 tries `POST /auth/refresh` once first; the redirect happens when that refresh fails, and it happens immediately for auth routes, requests with `skipAuthRefresh`, and every 403.
- `POST /auth/forgot-password` and `GET /auth/delete-token` return `CoolDownVo` on HTTP 200 and on HTTP 4xx when `data` is present. `CoolDownVo` is `{ cd: number, email?: string | null }`. The countdown uses `data.cd`. When `data` is absent, the client does not invent a duration. `email` is optional. It is a concrete masked string, already formatted by the backend (for example `f****@gmail.com`), only after a successful `GET /auth/delete-token`. On failure it is `null` or omitted. Forgot-password responses omit it.
- `GET /auth/delete-token` takes no body. It is GET even though it sends the delete-account email. When the account email is already verified, an HTTP 4xx body is still `CoolDownVo`: if `data` exists and has `cd`, the dialog starts or continues the resend countdown from `data.cd`. When the email is not verified, `data` is null. The dialog stays on the warning step, shows `message`, and asks the user to verify their email in the Email section on `/overview/account`. Treat `data` as optional. After a successful send, the dialog appends `data.email` to that `message` and bolds only the address. It does this only when `email` is a non-empty string. A null, missing, or blank `email`, or `data: null`, does not append anything and does not invent a mask. A later failed send with a null `email` removes a mask shown from the previous success. The client does not compute the mask and does not color the address. `GET /api/v1/account/email` is unchanged and still returns the full address.
- `DELETE /account` requires JSON `{ code: string }` (6 letters or numbers, checked in the client before submit). The response is `BaseVo<void>`. The UI shows `message`. A wrong code leaves the dialog open and shows that message on the code field. Success still signs the user out and redirects to `/login`. HTTP 401 and 403 keep the existing interceptor redirect to `/login`, with no extra handling on these endpoints.
- `GET /api/v1/myInfo/avatar` returns `BaseVo<AvatarVo>`. `AvatarVo` is `{ url: string }`, a full image URL (avatars are stored on Aliyun OSS). The contact page uses `data.url` as the avatar image source. A missing or empty `url`, or an HTTP 4xx body when there is no avatar, keeps the existing empty-avatar placeholder. `POST /api/v1/myInfo/avatar` (multipart field `avatar`) and `DELETE /api/v1/myInfo/avatar` are unchanged. Avatar uploads stay JPG, JPEG, and PNG. HTTP 401 and 403 still redirect to `/login`.
- Project writes are unchanged: `POST /api/v1/myInfo/projects`, `PUT /api/v1/myInfo/projects/{slug}`, and `DELETE /api/v1/myInfo/projects/{slug}`. List and detail stay `GET /api/v1/myInfo/projects` (optional `featured`) and `GET /api/v1/myInfo/projects/{slug}`. Create and edit add a cover control on the page. `antd-img-crop` opens at 16:9 and that ratio stays locked (`aspect`, `minAspect`, and `maxAspect` are all 16/9, and the aspect slider is off). Caption is optional and is the image alt. This version has no "is cover" checkbox; the uploaded image is the project's only hero, and the backend sets `is_hero`. An original file larger than 10MB is rejected before the crop modal, with a client message, so the tab does not open the cropper on a huge file. Accepted types are JPG, PNG, and WebP. After crop, the client scales the longest side to at most 1920px and compresses the file to at most 2MB (JPG and WebP reduce quality first; PNG stays lossless and is scaled down). With no image, the form shows a placeholder.
- The project-image upload path and the list/detail hero JSON field names are not in this repo, the backend `main` branch, or a committed OpenAPI document. `ProjectVo` and `ProjectDetailVo` have no image or caption fields, and there is no project-image endpoint. This admin build therefore does not call an upload or delete-image API and does not guess field names. Replacing a cover replaces the in-page preview only; it does not delete an existing image first. The edit page shows a placeholder until detail actually provides a display URL. List thumbnails and detail display URLs, including caption when present, stay a backend contract to wire once those names exist. HTTP 401 and 403 on the existing project routes still redirect to `/login`.

## Auth & Routing Notes

- Auth pages (`/login`, `/forgot-password`, `/reset-password`, `/verify-email`) use a fixed light background and do not follow the OS color scheme.
- Root path `/` and `/overview` redirect to `/overview/aboutme` via `src/proxy.ts` (route-only; no cookie gate). `/login`, `/verify-email`, `/forgot-password`, and `/reset-password` stay public.
- `/reset-password` calls `POST /auth/validate-reset-token` on entry. An expired or invalid token shows `message` and links back to `/forgot-password`. Submitting a new password uses `POST /auth/reset-password`.
- Auth cookie `ACCESS_TOKEN` is HttpOnly on the API origin (`SameSite=None; Secure; Path=/`). Frontend and API are cross-origin; the Next app never reads this cookie.
- Axios uses `withCredentials: true` so browser sends `ACCESS_TOKEN` on API calls.
- CSRF (double-submit): API still sets `XSRF_TOKEN` cookie (browser sends it with credentials). Because cross-origin JS cannot read that cookie, `LoginVo.xsrfToken` is stored in Zustand (persisted) and sent as header `Xsrf-Token` on POST/PUT/DELETE. Cookie `document.cookie` is only a same-site / localhost fallback.
- Auth enforcement: business API 401 → `POST /auth/refresh` once (shared in-flight promise), update Zustand `xsrfToken`/`username`, retry original request. Refresh / auth-route 401 or 403 → clear Zustand user + xsrfToken → redirect `/login`.
- Successful login navigates to `/overview/aboutme`.
