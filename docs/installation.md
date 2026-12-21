# Installation

## npm

```bash
npm install @blackcube/aurelia-webauthn
```

Peer dependencies: `aurelia` `^2.0.0-rc.2`, `@blackcube/aurelia-api` `^1.0.2`. ESM only.

```typescript
import { AbstractWebauthnAttribute, IWebauthnConfiguration, IWebauthnService, WebauthnConfiguration, WebauthnEvent, WebauthnRoute, type IWebauthnConfig } from '@blackcube/aurelia-webauthn';
```

One entry point, the package root; an ES module (`dist/index.es.js`) with its declarations (`dist/types/`).

## Registering

`WebauthnConfiguration` registers the two attributes. `@blackcube/aurelia-api` is registered by the application, with
its transports and its codecs (see its `docs/installation.md`):

```typescript
import Aurelia from 'aurelia';
import { ApiConfiguration } from '@blackcube/aurelia-api';
import { WebauthnConfiguration } from '@blackcube/aurelia-webauthn';

const au = new Aurelia();
au.register(ApiConfiguration, WebauthnConfiguration);
au.enhance({ host: document.body, component: {} });
```

With other routes than the defaults:

```typescript
au.register(WebauthnConfiguration.customize((options) => {
    options.loginChallengeUrl = '/login/passkey/challenge';
    options.tokenUrl = '/login/passkey';
}));
```

## Options

| Option | Default | Role |
|---|---|---|
| `enrolChallengeUrl` | `/account/passkeys/challenge` | answers the creation options, for the signed-in user |
| `enrolUrl` | `/account/passkeys` | receives `{challenge, name, credential}`, verifies and keeps the key |
| `loginChallengeUrl` | `/auth/passkeys/challenge` | answers the request options |
| `tokenUrl` | `/auth/passkeys/token` | receives `{challenge, credential}`, answers what the application gives after a login |

The URLs are resolved by `@blackcube/aurelia-api`: relative to its `baseUrl`, sent on its transports. The enrolment
routes need the signed-in user: the bearer or the session cookie of the application goes with them.

## The server side

The four routes are the application's. With `blackcube/webauthn` (Yii3), its documentation gives the handlers and the
login middleware (`docs/ceremonies.md`, `docs/middleware.md`):

| Route | Answers | Expects |
|---|---|---|
| `POST enrolChallengeUrl` | `getCreationOptions()` | — |
| `POST enrolUrl` | what the application wants (the new key) | `{challenge, name, credential}` |
| `POST loginChallengeUrl` | `getRequestOptions()` | — |
| `POST tokenUrl` | what the application wants (a token, a session) | `{challenge, credential}` |

The relying party identifier (`rpId`) of the server is the domain of the page, or a parent of it; the origin it checks
is the one of the page.

## Browsers

WebAuthn needs a secure context: HTTPS, or `localhost`. `isAvailable()` answers whether the browser has an
authenticator able to verify its holder; the attributes remove their element when it has none.

## Scripts

```bash
npm run build   # dist/: ES module, declarations
npm test        # the tests, in Chromium, against blackcube/webauthn under PHP
```

The tests need PHP and the dependencies of their server: `composer install` in `test/server-php`, which takes
`blackcube/webauthn` from the neighbouring `php/yii-webauthn` (a path repository).
