# @blackcube/aurelia-webauthn — LLM index

**Role:** browser side of Blackcube WebAuthn for Aurelia 2. A service, `IWebauthnService`, runs the two passkey ceremonies against the JSON contract of `blackcube/webauthn`: asks the options, calls `navigator.credentials.create()` / `get()`, posts `{challenge, name, credential}` / `{challenge, credential}`, bytes in base64url. Two custom attributes, `webauthn-enrol` and `webauthn-login`, run them on a click and dispatch the outcome as `webauthn-done` / `webauthn-failed`. No markup of its own. Requests go through `@blackcube/aurelia-api`.

## Package card

| | |
|---|---|
| Package | `@blackcube/aurelia-webauthn` (`package.json:2`) |
| Entry point | the package root only (`src/index.ts:16-35`, `:58`): `WebauthnConfiguration`, `IWebauthnConfiguration`, `IWebauthnService`, `WebauthnService`, `AbstractWebauthnAttribute`, `WebauthnEnrolCustomAttribute`, `WebauthnLoginCustomAttribute`, `WebauthnEvent`, `WebauthnRoute`; types `IWebauthnConfig`, `IWebauthnCreationOptions`, `IWebauthnRequestOptions`, `IWebauthnCredentialDescriptor`, `IWebauthnRegistration`, `IWebauthnAssertion` |
| Attributes | `webauthn-enrol`, default property `name` (`src/attributes/webauthn-enrol.ts:10`); `webauthn-login` (`src/attributes/webauthn-login.ts:10`) |
| Defaults | `/account/passkeys/challenge`, `/account/passkeys`, `/auth/passkeys/challenge`, `/auth/passkeys/token` (`src/enums/webauthn.ts:2-7`, `src/configure.ts:22-27`) |
| Events | `webauthn-done`, `webauthn-failed` (`src/enums/webauthn.ts:10-13`), bubbling `CustomEvent` (`src/attributes/abstract-webauthn-attribute.ts:60-65`) |
| Builds | one ES module `dist/index.es.js`, declarations `dist/types/` (`vite.config.mts`, `package.json` `build`); `aurelia`, `@aurelia/*` and `@blackcube/aurelia-api` stay external |
| Requires | peer `aurelia` ^2.0.0-rc.2, peer `@blackcube/aurelia-api` ^1.0.2 (a refusal without body rejects with `ApiRefusal` from 1.0.2 on) |
| Application side | `blackcube/webauthn` (Packagist, GitHub `blackcubeio/webauthn`) |
| License | BSD-3-Clause |

## Rules

- The options and the verification are the server's; the service only translates JSON ↔ binary and posts back the challenge as issued (`src/services/webauthn-service.ts:67-119`).
- The native options are built, the answer of the server is never modified; `extensions` (`credProps`) is passed through (`:132-151`).
- Every binary field crosses JSON in base64url without padding (`:242-262`).
- Requests are `IApiService.url(...).toJson().post()` of `@blackcube/aurelia-api` (`:70`, `:78-81`, `:99`, `:107-110`): its codecs set the bearer and CSRF; a status ≥ 400 rejects with `ApiRefusal`.
- The attributes draw nothing: element removed when `isAvailable()` is false (`src/attributes/abstract-webauthn-attribute.ts:21-29`), `disabled` while the ceremony runs, enabled again BEFORE the event (`:45-58`).
- Nothing is `final`, members are `protected`: the application extends `WebauthnService` or `AbstractWebauthnAttribute`.

## Parts

| File | Content | Read when |
|---|---|---|
| `service.md` | `IWebauthnService`: methods, requests, translation, refusals. | before running a ceremony from code |
| `attributes.md` | `webauthn-enrol`, `webauthn-login`, `AbstractWebauthnAttribute`: markup, lifecycle, events. | before putting a button on a page |
| `configuration.md` | `WebauthnConfiguration`, `customize()`, `IWebauthnConfiguration`, the routes. | before registering or changing a route |
| `integration.md` | Installation, `@blackcube/aurelia-api`, the server side, the tests. | before plugging the package in |
| `extension.md` | What can be changed and how, what cannot. | before changing or extending the package |
