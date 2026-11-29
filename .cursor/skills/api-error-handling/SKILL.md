---
name: api-error-handling
description: Stable API error-handling and user-facing message conventions for this admin frontend. Use whenever calling or handling APIs, reading BaseVo, handling 4xx, 401, or 403, or showing success, error, or cooldown messages.
---

# API error handling

Stable API-handling rules for this repo. Do not put version-specific endpoint contracts into this skill; those belong in README.

## API errors and messages

- Success stays HTTP 2xx, and the success body stays the existing `BaseVo` shape.
- All other business and system errors return 4xx. Read `BaseVo` from `error.response.data`. OpenAPI may only document 200, 401, and 403; other 4xx can still occur and should be handled the same way when the body is `BaseVo`.
- 401 and 403 still redirect to `/login`. Do not add special-case handling that skips this redirect.
- The Axios client already turns business 4xx (not 401, 403, or 5xx) that include a `BaseVo` body into a resolved `BaseVo`. Keep that behavior.
- User-visible success and error copy comes from the backend `message`. Do not hardcode those strings in the UI.
- When a response includes cooldown data (`data.cd`), show the countdown from that value (for example "Resend in Xs"). Do not hardcode the number of seconds. Treat `data` as optional when it may be `null`.
