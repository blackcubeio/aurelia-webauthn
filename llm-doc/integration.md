# aurelia-webauthn — Integration

## Split

- Package: the service, the two attributes and their abstract base, the configuration of the routes. No markup, no style, no route.
- `@blackcube/aurelia-api` (peer): the requests, their codecs (bearer, CSRF), `ApiRefusal`.
- Application: the buttons and what follows a ceremony (session, token, list of keys), the four routes and the verification, with `blackcube/webauthn` (Yii3).

## Installation

```bash
npm install @blackcube/aurelia-webauthn
```

The package ships `dist/`, `docs/`, `llm-doc/` and `CHANGELOG.md` (`package.json` `files`); `prepublishOnly` builds `dist/`. `test/` is not shipped.

## Registration

```typescript
const au = new Aurelia();
au.register(ApiConfiguration, WebauthnConfiguration);
au.enhance({ host: document.body, component: {} });
```

## Application side (`blackcube/webauthn`)

| Browser | Yii3 (`blackcube/webauthn`) |
|---|---|
| `POST enrolChallengeUrl` → creation options | `PasskeyChallenges::issue(ChallengePurpose::Enrol, $userId)`, `Webauthn::getCreationOptions()` |
| `POST enrolUrl` `{challenge, name, credential}` | `take($challenge, Enrol)`, owner check, `verifyRegistration()`, the application's `Passkey` saved |
| `POST loginChallengeUrl` → request options | `issue(ChallengePurpose::Login)`, `getRequestOptions($challenge, $request)` |
| `POST tokenUrl` `{challenge, credential}` | the application's `PasskeyMiddleware` (extends `AbstractPasskeyMiddleware`), then its sign-in handler |

`WebauthnConfig` of the server: `rpId` = the domain of the page (or a parent), `origin` = the origin of the page. A refusal of the middleware is an empty 401: `@blackcube/aurelia-api` ≥ 1.0.2 turns it into an `ApiRefusal`.

## Tests

- Vitest in browser mode, Chromium by Playwright (`vitest.config.mts`), `test/webauthn.spec.ts`: 7 tests on 2026-12-22 — enrolment then login, a second enrolment refused (`InvalidStateError`), a login without key (`NotAllowedError`), a key unknown to the server (`ApiRefusal`), both attributes on a click, `webauthn-failed`, the elements removed without authenticator. No mock.
- The authenticator is the virtual one of Chromium, added by the DevTools protocol (`cdp()` of `vitest/browser`, `WebAuthn.addVirtualAuthenticator`: ctap2, internal, resident key, user verified) (`test/bench.ts`).
- The server is `blackcube/webauthn` under `php -S` (`test/server-php/router.php`, started by `test/global-setup.ts` on a free port): the sample `Passkey`, migration, `PasskeyCeremonies` and `PasskeyMiddleware` of the package, keys in SQLite and challenges in a `FileCache` under the temporary directory (`PasskeyChallenges` also receives a `Session`, unused while the cache persists), `rpId` `localhost`, origin read from the `Origin` header; `POST /reset` empties both. Its dependencies: `composer install` in `test/server-php`, `blackcube/webauthn` `^2.0` from Packagist.

```bash
npm install
(cd test/server-php && composer install)
npm test
npm run build
```
