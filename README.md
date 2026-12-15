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
NEXT_PUBLIC_PUBLIC_SITE_URL=https://web-profolio-felix.vercel.app/
```

The frontend API base URL is resolved as:

```text
${NEXT_PUBLIC_API_BASE_URL}/api/v1
```

`NEXT_PUBLIC_PUBLIC_SITE_URL` is the public portfolio site opened from Overview (frontend 2.3.0). The admin reads that variable and does not hard-code the address. The value above is the production example, [https://web-profolio-felix.vercel.app/](https://web-profolio-felix.vercel.app/). Leave the variable unset to hide the open button. This admin does not change the public site.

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

## Version

Frontend package version 2.4.0. About, core skills, working experience, education, contact, and projects read and write zh-HK (`ZhHk`) and zh-CN (`ZhCn`) beside English. A cleared project language field is sent as `null`. Overview is the post-login home. It calls `GET /api/v1/auth/me`, then `GET /api/v1/account/email`. It does not call `GET /api/v1/me`.

## Main Routes

- `/login`: login, captcha, register modal
- `/forgot-password`: request a reset link with registration email + captcha; prompt is `BaseVo.message`; cooldown seconds come from `data.cd` on both HTTP 200 and HTTP 4xx (`data === null` is a captcha error: refresh captcha, no countdown)
- `/reset-password`: email link `?token=`; validates the token on entry, then shows the new-password form
- `/verify-email`: email link `?token=` confirms the address
- `/overview`: post-login home. Welcome text uses the auth-store `username` (not a user id). The public-site link opens `NEXT_PUBLIC_PUBLIC_SITE_URL` in a new tab when that variable is set. Repository links are [web-resume-admin](https://github.com/FelixSiuu/web-resume-admin) and [java-resume-backend-public](https://github.com/FelixSiuu/java-resume-backend-public) only. Shortcuts use the existing editor routes listed below. On load, `useSessionProbe` awaits `GET /api/v1/auth/me`, and only after that request settles does the page call `GET /api/v1/account/email`. The two requests are not parallel. Logged-in calls still use the HttpOnly `ACCESS_TOKEN` cookie.
- `/overview/account`: email, password, and delete account. Delete stays in one dialog. `Send verification code` calls `GET /auth/delete-token`, then `Permanently delete` calls `DELETE /account` with `{ code }`. Cancel or close does not delete the account. After a successful send, a non-empty `CoolDownVo.email` is appended to the backend `message` in bold. The account email section still shows the full address from `GET /account/email`.
- `/overview/aboutme`: English `paragraph`, plus optional `paragraphZhHk` and `paragraphZhCn`.
- `/overview/coreskills`: English `summary` and `details`, plus optional `summaryZhHk`, `summaryZhCn`, `detailsZhHk`, and `detailsZhCn`.
- `/overview/workingexperience`: English job title, company, and location, plus optional `jobTitleZhHk`, `jobTitleZhCn`, `companyZhHk`, `companyZhCn`, `locationZhHk`, and `locationZhCn`. Each key responsibility has English title and text, plus optional `titleZhHk`, `titleZhCn`, `responsibilityZhHk`, and `responsibilityZhCn`.
- `/overview/education`: English institution, degree, major, and location, plus optional `institutionZhHk`, `institutionZhCn`, `degreeZhHk`, `degreeZhCn`, `majorZhHk`, `majorZhCn`, `locationZhHk`, and `locationZhCn`.
- `/overview/contact`: contact fields and avatar. Title and address also have optional `titleZhHk`, `titleZhCn`, `addressZhHk`, and `addressZhCn`. Those language fields have no public checkbox. The preview image source is `data.url` from `GET /api/v1/myInfo/avatar`.
- `/overview/projects`: project list (drag reorder; grouping disables reorder). A row shows `heroImage.url` as a thumbnail when that url is a non-empty string, with `heroImage.caption` as the alt when present. `captionZhHk` and `captionZhCn` are not the alt. Thumbnails use `object-cover`.
- `/overview/projects/new`: create project, including the cover crop control and optional zh-HK and zh-CN fields beside each bilingual project text field and the cover caption. The project is created first. A cropped file still held in the browser is uploaded only after that create succeeds.
- `/overview/projects/[slug]`: edit project (slug is editable), including the same language fields and cover control. The saved cover comes from `heroImage` on the detail response. The project update is saved first; a new cropped file is uploaded afterward with the slug from the form.
- `/overview/export-pdf`

## API responses

- HTTP 2xx is success. The body is `BaseVo` (`isSuccess`, `code`, `message`, `data`). The Axios success interceptor returns `response.data` and does not reshape it.
- Every other error is HTTP 4xx. The body is also `BaseVo`, carried on `error.response.data`. The client reads `message`, and `data` when it is present. Success and error copy shown in the UI come from that `message`.
- HTTP 401 and 403 are not turned into page-level business results. The interceptor calls `handleUnauthorized()`, which clears the session and redirects to `/login` unless the page is already `/login`. A business API 401, including `GET /auth/me` and `GET /auth/delete-token`, tries `POST /auth/refresh` once first, then retries the original request. Refresh is skipped only for the refresh request itself (`skipAuthRefresh`), a request that was already retried (`_retry`), or a 401 that has no request config. If refresh fails, `handleUnauthorized` runs. HTTP 403 still redirects immediately, with no refresh. Login, register, captcha, logout, forgot-password, reset-password, validate-reset-token, and verify-email do not check login state and do not return HTTP 401. Those calls do not set `skipAuthRefresh`.
- `POST /auth/forgot-password` and `GET /auth/delete-token` return `CoolDownVo` on HTTP 200 and on HTTP 4xx when `data` is present. `CoolDownVo` is `{ cd: number, email?: string | null }`. The countdown uses `data.cd`. When `data` is absent, the client does not invent a duration. `email` is optional. It is a concrete masked string, already formatted by the backend (for example `f****@gmail.com`), only after a successful `GET /auth/delete-token`. On failure it is `null` or omitted. Forgot-password responses omit it.
- `GET /auth/delete-token` takes no body. It is GET even though it sends the delete-account email. When the account email is already verified, an HTTP 4xx body is still `CoolDownVo`: if `data` exists and has `cd`, the dialog starts or continues the resend countdown from `data.cd`. When the email is not verified, `data` is null. The dialog stays on the warning step, shows `message`, and asks the user to verify their email in the Email section on `/overview/account`. Treat `data` as optional. After a successful send, the dialog appends `data.email` to that `message` and bolds only the address. It does this only when `email` is a non-empty string. A null, missing, or blank `email`, or `data: null`, does not append anything and does not invent a mask. A later failed send with a null `email` removes a mask shown from the previous success. The client does not compute the mask and does not color the address. `GET /api/v1/account/email` is unchanged and still returns the full address.
- `DELETE /account` requires JSON `{ code: string }` (6 letters or numbers, checked in the client before submit). The response is `BaseVo<void>`. The UI shows `message`. A wrong code leaves the dialog open and shows that message on the code field. Success still signs the user out and redirects to `/login`. HTTP 401 and 403 keep the existing interceptor redirect to `/login`, with no extra handling on these endpoints.
- Overview public API rows are full URLs: `${NEXT_PUBLIC_API_BASE_URL}/api/v1/public/{username}/...`, with `{username}` from the auth store. Paths in 2.3.0: `about`, `coreSkills`, `workingExperiences`, `education`, `contact`, `avatar`, `projects`, and `projects?featured=true`. `resume` and `resume/export` are not listed (HTML and PDF, not JSON). Each row has an Execute button that GETs that URL through the shared client. The panel shows JSON only. If the client already has an object, that object is used; a string body is passed through `JSON.parse`. The text is `JSON.stringify(obj, null, 2)` inside `<pre><code>`. Image bytes and image URLs in the payload are not turned into DOM images. `JSON.stringify` does not insert spaces or line breaks inside string values. The `<code>` element wraps with CSS only (`white-space: pre-wrap` and `overflow-wrap: anywhere`), so copied text stays a complete contiguous string. HTTP 2xx and business HTTP 4xx stay `BaseVo`. HTTP 401 and 403 still redirect to `/login`.
- Overview calls `GET /api/v1/auth/me` before `GET /api/v1/account/email`. The shared client base is `/api/v1`, so the probe request path is `/auth/me`. It is not `/me` and not `/api/v1/me`. GET sends the existing HttpOnly `ACCESS_TOKEN` cookie and does not send `Xsrf-Token`. Success is HTTP 2xx `BaseVo` with `data: null`. The response does not supply `username`; the welcome text still uses the auth store. The page awaits that request until it settles (resolved or rejected), then awaits `GET /api/v1/account/email`. It does not start the email request in parallel. Both calls use the existing Axios client only. Business HTTP 4xx with a `BaseVo` body stay resolved `BaseVo`. A 401 on `GET /api/v1/auth/me` tries `POST /auth/refresh` once, then retries the probe. If that refresh fails, the shared interceptor redirects to `/login`. HTTP 403 redirects immediately, with no refresh.
- `GET /api/v1/account/email` on Overview runs only after the session probe settles. It returns `BaseVo<EmailVo>`. `EmailVo` is `{ email: string, verified: boolean, nextStepMessage?: string }`. The page shows `email`, a verified or unverified tag from `verified`, and `nextStepMessage` when it is present. A failed call shows `message`. HTTP 401 and 403 still redirect to `/login`.
- `GET /api/v1/myInfo/avatar` returns `BaseVo<AvatarVo>`. `AvatarVo` is `{ url: string }`, a full image URL (avatars are stored on Aliyun OSS). The contact page uses `data.url` as the avatar image source. A missing or empty `url`, or an HTTP 4xx body when there is no avatar, keeps the existing empty-avatar placeholder. `POST /api/v1/myInfo/avatar` (multipart field `avatar`) and `DELETE /api/v1/myInfo/avatar` are unchanged. Avatar uploads stay JPG, JPEG, and PNG. HTTP 401 and 403 still redirect to `/login`.
- Admin content reads and writes include a `ZhHk` field and a `ZhCn` field beside each bilingual English field. Each is `string | null` on read. A save sends every language field for that record. Editing one language keeps the others. One language is never copied into another. About (`GET`/`POST /api/v1/myInfo/about`, `PUT /api/v1/myInfo/about/{id}`): `paragraphZhHk`, `paragraphZhCn`. Core skills (`GET`/`POST /api/v1/myInfo/coreSkills`, `PUT /api/v1/myInfo/coreSkills/{id}`): `summaryZhHk`, `summaryZhCn`, `detailsZhHk`, `detailsZhCn`. Working experience (`GET`/`POST /api/v1/myInfo/workingExperiences`, `POST /api/v1/myInfo/workingExperiences/{id}`): `jobTitleZhHk`, `jobTitleZhCn`, `companyZhHk`, `companyZhCn`, `locationZhHk`, `locationZhCn`, and on each key responsibility `titleZhHk`, `titleZhCn`, `responsibilityZhHk`, `responsibilityZhCn`. Education (`GET`/`POST /api/v1/myInfo/education`, `POST /api/v1/myInfo/education/{id}`): `institutionZhHk`, `institutionZhCn`, `degreeZhHk`, `degreeZhCn`, `majorZhHk`, `majorZhCn`, `locationZhHk`, `locationZhCn`. Contact (`GET`/`POST /api/v1/myInfo/contact`): `titleZhHk`, `titleZhCn`, `addressZhHk`, `addressZhCn`. A blank contact language field is sent as `null`. `publicMap` does not gain keys for those language fields. Project create and update (`POST /api/v1/myInfo/projects`, `PUT /api/v1/myInfo/projects/{slug}`, `ProjectDto`): `nameZhHk`, `nameZhCn`, `valueZhHk`, `valueZhCn`, `summaryZhHk`, `summaryZhCn`, `roleZhHk`, `roleZhCn`, `durationZhHk`, `durationZhCn`, `challengeZhHk`, `challengeZhCn`, `solutionZhHk`, `solutionZhCn`, `impactZhHk`, `impactZhCn`. Each is trimmed. A cleared or blank project language field is sent as `null`, not as `""` and not as a copy of English or the other Chinese value. List and detail return the same project language fields. `role`, `duration`, `challenge`, `solution`, and `impact`, and their `ZhHk` / `ZhCn` pairs, are on detail.
- Project text writes stay `POST /api/v1/myInfo/projects` and `PUT /api/v1/myInfo/projects/{slug}` with `ProjectDto`. That JSON has no image fields. `DELETE /api/v1/myInfo/projects/{slug}` deletes the project. List and detail stay `GET /api/v1/myInfo/projects` (optional `featured`) and `GET /api/v1/myInfo/projects/{slug}`. Both responses include `heroImage: { url: string; caption: string | null; captionZhHk: string | null; captionZhCn: string | null } | null`. A missing or null `heroImage`, or a blank `url`, means there is no cover. `caption`, `captionZhHk`, and `captionZhCn` are null when that language has no caption. The list uses `url` as the thumbnail. Detail uses `url` as the cover and the English `caption` as its alt. `captionZhHk` and `captionZhCn` are not the alt.
- Create and edit crop a cover with `antd-img-crop`. The crop aspect slider is allowed and defaults to 16:9. Caption is optional and is the image alt. There is no "is cover" checkbox; the backend sets `is_hero`. The file the user selects must be JPG, PNG, or WebP and at most 5MB. A different type, or a selected file over 5MB, is rejected before the crop modal and is not uploaded; that size message refers to the selected file. The frontend does not compress or transcode the crop. `antd-img-crop` still exports a new file with `canvas.toBlob`, and that exported file is what would be posted. If the selected file was valid but the export is over 5MB (a tightly compressed PNG can grow when the cropper re-encodes it as a lossless PNG), the UI says the image grew during cropping, even though the selected file was within the limit, and asks for a smaller image or a different format such as JPEG. That message is not the selected-file size message, and the export is not sent. The hero upload also refuses a file over 5MB or a type other than JPG, PNG, or WebP, so `POST /api/v1/myInfo/projects/hero-image/{slug}` does not happen. Files of 2MB or less are stored as-is by the backend. Files larger than 2MB and up to 5MB are compressed by the backend. The cropped file stays in the browser until save. The cover preview on the create and edit pages uses `object-contain`. While a new file, a cover removal, or a changed caption on a saved cover is pending, the Cover section shows a red note to click Create Project or Save Project below. A saved cover on first load, a caption typed on create before any image exists, and clearing a pending file do not show that note.
- Save order on create and edit: await the project `POST` or `PUT` until it succeeds. Only then, if a cropped file is still stored, `POST /api/v1/myInfo/projects/hero-image/{slug}`. The slug is the form slug after create, or the new slug when an edit changed it. The two calls are not parallel, and the cover is not uploaded before the project save. If create succeeds and the hero upload fails, the project is not rolled back; the UI shows the hero `message` and opens `/overview/projects/{slug}` so the cover can be tried again. If no cropped file is stored, the hero upload is not called. A new upload or replace sends the current English, zh-HK, and zh-CN captions with that file and does not also update the caption by itself.
- `POST /api/v1/myInfo/projects/hero-image/{slug}` is `multipart/form-data`. The file part is `file`. When any caption language is non-empty, a second part named `projectImageDto` is `application/json` with `{ caption: string | null, captionZhHk: string | null, captionZhCn: string | null }`. Each blank language in that part is `null`. The part is omitted only when every language is blank. The client does not set `Content-Type` itself (`Content-Type: false` clears the JSON default) so the browser supplies the multipart boundary. The shared Axios client times out after 10 seconds. This hero-image POST overrides that with 60 seconds so a cover of up to 5MB can finish uploading while the backend compresses it and stores it. Other API calls keep the 10 second timeout. If this upload still does not return, the UI shows `The cover upload timed out before the server responded. Try again.` Replacing a cover is another POST; the frontend does not delete the old image first. `DELETE /api/v1/myInfo/projects/hero-image/{slug}` removes a saved cover and has no body. That delete also waits until the project save succeeds, then uses the form slug, and does not also update the caption. `PUT /api/v1/myInfo/projects/hero-image/{slug}/caption` updates only the captions of the existing cover. The body is JSON `{ caption: string | null, captionZhHk: string | null, captionZhCn: string | null }` and does not include a file. The form sends all three trimmed. Clearing a field sends that field as `""`, including `{ "caption": "" }` when the English caption is cleared. A caller that passes `null` for a field sends `null`; both clear that language, and the other languages in the same body stay as sent. This PUT runs in the same follow-up step, after the project save, only when a saved cover's English, zh-HK, or zh-CN caption changed and there is no staged file and no pending remove. Create with a caption and no file does not call it. If the project save succeeds and this PUT fails, the project is kept, the UI shows the API `message`, and create opens `/overview/projects/{slug}` so the caption can be tried again. An unchanged caption does not call it. Success and error copy for these calls is the backend `message`. HTTP 401 and 403 still redirect to `/login`.

## Auth & Routing Notes

- Auth pages (`/login`, `/forgot-password`, `/reset-password`, `/verify-email`) use a fixed light background and do not follow the OS color scheme.
- Root path `/` redirects to `/overview` via `src/proxy.ts` (307, route-only; no cookie gate). `/overview` is not redirected. `/login`, `/verify-email`, `/forgot-password`, and `/reset-password` stay public.
- `/reset-password` calls `POST /auth/validate-reset-token` on entry. An expired or invalid token shows `message` and links back to `/forgot-password`. Submitting a new password uses `POST /auth/reset-password`.
- Auth cookie `ACCESS_TOKEN` is HttpOnly on the API origin (`SameSite=None; Secure; Path=/`). Frontend and API are cross-origin; the Next app never reads this cookie.
- Axios uses `withCredentials: true` so browser sends `ACCESS_TOKEN` on API calls.
- CSRF (double-submit): API still sets `XSRF_TOKEN` cookie (browser sends it with credentials). Because cross-origin JS cannot read that cookie, `LoginVo.xsrfToken` is stored in Zustand (persisted) and sent as header `Xsrf-Token` on POST/PUT/DELETE. Cookie `document.cookie` is only a same-site / localhost fallback.
- Auth enforcement: a business API 401, including `GET /auth/me` and `GET /auth/delete-token`, tries `POST /auth/refresh` once (shared in-flight promise), updates Zustand `xsrfToken`/`username`, and retries the original request. Refresh is skipped only when the request sets `skipAuthRefresh` (the refresh call itself), the request was already retried (`_retry`), or the 401 has no config. A failed refresh, or any HTTP 403, clears Zustand user + xsrfToken and redirects to `/login` unless the page is already `/login`.
- Successful login navigates to `/overview`. The sidebar Overview item uses that same route. Editor items stay on their existing routes, and a path such as `/overview/aboutme` still selects About Me rather than Overview. Below 480px the sidebar collapses to its icons so the page content keeps a usable width. Long public URLs and JSON stay inside that column: wrapping is CSS only (`white-space: pre-wrap`, `overflow-wrap: anywhere`).
