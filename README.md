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
- `/overview/projects`: project list (drag reorder; grouping disables reorder). A row shows `heroImage.url` as a thumbnail when that url is a non-empty string, with `heroImage.caption` as the alt when present. Thumbnails use `object-cover`.
- `/overview/projects/new`: create project, including the cover crop control. The project is created first. A cropped file still held in the browser is uploaded only after that create succeeds.
- `/overview/projects/[slug]`: edit project (slug is editable), including the same cover control. The saved cover comes from `heroImage` on the detail response. The project update is saved first; a new cropped file is uploaded afterward with the slug from the form.
- `/overview/export-pdf`

## API responses

- HTTP 2xx is success. The body is `BaseVo` (`isSuccess`, `code`, `message`, `data`). The Axios success interceptor returns `response.data` and does not reshape it.
- Every other error is HTTP 4xx. The body is also `BaseVo`, carried on `error.response.data`. The client reads `message`, and `data` when it is present. Success and error copy shown in the UI come from that `message`.
- HTTP 401 and 403 are not turned into page-level business results. The interceptor calls `handleUnauthorized()`, which redirects to `/login`. A business API 401 tries `POST /auth/refresh` once first; the redirect happens when that refresh fails, and it happens immediately for auth routes, requests with `skipAuthRefresh`, and every 403.
- `POST /auth/forgot-password` and `GET /auth/delete-token` return `CoolDownVo` on HTTP 200 and on HTTP 4xx when `data` is present. `CoolDownVo` is `{ cd: number, email?: string | null }`. The countdown uses `data.cd`. When `data` is absent, the client does not invent a duration. `email` is optional. It is a concrete masked string, already formatted by the backend (for example `f****@gmail.com`), only after a successful `GET /auth/delete-token`. On failure it is `null` or omitted. Forgot-password responses omit it.
- `GET /auth/delete-token` takes no body. It is GET even though it sends the delete-account email. When the account email is already verified, an HTTP 4xx body is still `CoolDownVo`: if `data` exists and has `cd`, the dialog starts or continues the resend countdown from `data.cd`. When the email is not verified, `data` is null. The dialog stays on the warning step, shows `message`, and asks the user to verify their email in the Email section on `/overview/account`. Treat `data` as optional. After a successful send, the dialog appends `data.email` to that `message` and bolds only the address. It does this only when `email` is a non-empty string. A null, missing, or blank `email`, or `data: null`, does not append anything and does not invent a mask. A later failed send with a null `email` removes a mask shown from the previous success. The client does not compute the mask and does not color the address. `GET /api/v1/account/email` is unchanged and still returns the full address.
- `DELETE /account` requires JSON `{ code: string }` (6 letters or numbers, checked in the client before submit). The response is `BaseVo<void>`. The UI shows `message`. A wrong code leaves the dialog open and shows that message on the code field. Success still signs the user out and redirects to `/login`. HTTP 401 and 403 keep the existing interceptor redirect to `/login`, with no extra handling on these endpoints.
- `GET /api/v1/myInfo/avatar` returns `BaseVo<AvatarVo>`. `AvatarVo` is `{ url: string }`, a full image URL (avatars are stored on Aliyun OSS). The contact page uses `data.url` as the avatar image source. A missing or empty `url`, or an HTTP 4xx body when there is no avatar, keeps the existing empty-avatar placeholder. `POST /api/v1/myInfo/avatar` (multipart field `avatar`) and `DELETE /api/v1/myInfo/avatar` are unchanged. Avatar uploads stay JPG, JPEG, and PNG. HTTP 401 and 403 still redirect to `/login`.
- Project text writes stay `POST /api/v1/myInfo/projects` and `PUT /api/v1/myInfo/projects/{slug}` with `ProjectDto`. That JSON has no image fields. `DELETE /api/v1/myInfo/projects/{slug}` deletes the project. List and detail stay `GET /api/v1/myInfo/projects` (optional `featured`) and `GET /api/v1/myInfo/projects/{slug}`. Both responses include `heroImage: { url: string; caption: string | null } | null`. A missing or null `heroImage`, or a blank `url`, means there is no cover. `caption` is null when the cover has no caption. The list uses `url` as the thumbnail. Detail uses `url` as the cover and `caption` as its alt.
- Create and edit crop a cover with `antd-img-crop`. The crop aspect slider is allowed and defaults to 16:9. Caption is optional and is the image alt. There is no "is cover" checkbox; the backend sets `is_hero`. The file the user selects must be JPG, PNG, or WebP and at most 5MB. A different type, or a selected file over 5MB, is rejected before the crop modal and is not uploaded; that size message refers to the selected file. The frontend does not compress or transcode the crop. `antd-img-crop` still exports a new file with `canvas.toBlob`, and that exported file is what would be posted. If the selected file was valid but the export is over 5MB (a tightly compressed PNG can grow when the cropper re-encodes it as a lossless PNG), the UI says the image grew during cropping, even though the selected file was within the limit, and asks for a smaller image or a different format such as JPEG. That message is not the selected-file size message, and the export is not sent. The hero upload also refuses a file over 5MB or a type other than JPG, PNG, or WebP, so `POST /api/v1/myInfo/projects/hero-image/{slug}` does not happen. Files of 2MB or less are stored as-is by the backend. Files larger than 2MB and up to 5MB are compressed by the backend. The cropped file stays in the browser until save. The cover preview on the create and edit pages uses `object-contain`. While a new file, a cover removal, or a changed caption on a saved cover is pending, the Cover section shows a red note to click Create Project or Save Project below. A saved cover on first load, a caption typed on create before any image exists, and clearing a pending file do not show that note.
- Save order on create and edit: await the project `POST` or `PUT` until it succeeds. Only then, if a cropped file is still stored, `POST /api/v1/myInfo/projects/hero-image/{slug}`. The slug is the form slug after create, or the new slug when an edit changed it. The two calls are not parallel, and the cover is not uploaded before the project save. If create succeeds and the hero upload fails, the project is not rolled back; the UI shows the hero `message` and opens `/overview/projects/{slug}` so the cover can be tried again. If no cropped file is stored, the hero upload is not called. A new upload or replace sends the current caption with that file and does not also update the caption by itself.
- `POST /api/v1/myInfo/projects/hero-image/{slug}` is `multipart/form-data`. The file part is `file`. When the caption is non-empty, a second part named `projectImageDto` is `application/json` with `{ caption: string }`. The part is omitted when there is no caption. The client does not set `Content-Type` itself (`Content-Type: false` clears the JSON default) so the browser supplies the multipart boundary. The shared Axios client times out after 10 seconds. This hero-image POST overrides that with 60 seconds so a cover of up to 5MB can finish uploading while the backend compresses it and stores it. Other API calls keep the 10 second timeout. If this upload still does not return, the UI shows `The cover upload timed out before the server responded. Try again.` Replacing a cover is another POST; the frontend does not delete the old image first. `DELETE /api/v1/myInfo/projects/hero-image/{slug}` removes a saved cover and has no body. That delete also waits until the project save succeeds, then uses the form slug, and does not also update the caption. `PUT /api/v1/myInfo/projects/hero-image/{slug}/caption` updates only the caption of the existing cover. The body is JSON `{ caption: string | null }` and does not include a file. The form sends the trimmed caption. Clearing the field sends `{ "caption": "" }`. A caller that passes `null` sends `{ "caption": null }`; both clear the caption. This PUT runs in the same follow-up step, after the project save, only when a saved cover's caption changed and there is no staged file and no pending remove. Create with a caption and no file does not call it. If the project save succeeds and this PUT fails, the project is kept, the UI shows the API `message`, and create opens `/overview/projects/{slug}` so the caption can be tried again. An unchanged caption does not call it. Success and error copy for these calls is the backend `message`. HTTP 401 and 403 still redirect to `/login`.

## Auth & Routing Notes

- Auth pages (`/login`, `/forgot-password`, `/reset-password`, `/verify-email`) use a fixed light background and do not follow the OS color scheme.
- Root path `/` and `/overview` redirect to `/overview/aboutme` via `src/proxy.ts` (route-only; no cookie gate). `/login`, `/verify-email`, `/forgot-password`, and `/reset-password` stay public.
- `/reset-password` calls `POST /auth/validate-reset-token` on entry. An expired or invalid token shows `message` and links back to `/forgot-password`. Submitting a new password uses `POST /auth/reset-password`.
- Auth cookie `ACCESS_TOKEN` is HttpOnly on the API origin (`SameSite=None; Secure; Path=/`). Frontend and API are cross-origin; the Next app never reads this cookie.
- Axios uses `withCredentials: true` so browser sends `ACCESS_TOKEN` on API calls.
- CSRF (double-submit): API still sets `XSRF_TOKEN` cookie (browser sends it with credentials). Because cross-origin JS cannot read that cookie, `LoginVo.xsrfToken` is stored in Zustand (persisted) and sent as header `Xsrf-Token` on POST/PUT/DELETE. Cookie `document.cookie` is only a same-site / localhost fallback.
- Auth enforcement: business API 401 → `POST /auth/refresh` once (shared in-flight promise), update Zustand `xsrfToken`/`username`, retry original request. Refresh / auth-route 401 or 403 → clear Zustand user + xsrfToken → redirect `/login`.
- Successful login navigates to `/overview/aboutme`.
