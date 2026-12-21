# aurelia-webauthn — Service

`WebauthnService` (`src/services/webauthn-service.ts:29`), `IWebauthnService` = `DI.createInterface(..., x => x.singleton(WebauthnService))` (`:12-16`): one per container.

Constructor (`:30-36`): `resolve()` of `ILogger` (scope `WebauthnService`), `IPlatform`, `IApiService` (`@blackcube/aurelia-api`), `IWebauthnConfiguration`; all `protected readonly`.

## Methods

| Method | Lines | Does |
|---|---|---|
| `isAvailable(): Promise<boolean>` | `:41-61` | `false` without `window.PublicKeyCredential`; else `PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()`, `false` on rejection |
| `enrol<T>(name = '', challengeUrl = '', enrolUrl = ''): Promise<T>` | `:67-90` | `POST enrolChallengeUrl` → `credentials.create({publicKey})` → `POST enrolUrl` `{challenge, name, credential}` → the body |
| `login<T>(challengeUrl = '', tokenUrl = ''): Promise<T>` | `:96-119` | `POST loginChallengeUrl` → `credentials.get({publicKey})` → `POST tokenUrl` `{challenge, credential}` → the body |
| `urlOf(url, key)` (protected) | `:124-130` | `url` when not empty, else the option `key` |

Each request: `apiService.url(url).toJson().post()`; the second one adds `.fromJson(body)`. A rejection is logged (`Enrolment failed` `:87`, `Login failed` `:116`) and rethrown.

## Translation

| Protected method | Lines | JSON → native / native → JSON |
|---|---|---|
| `toCreationOptions(json)` | `:132-151` | `challenge`, `user.id` decoded; `timeout`, `extensions`, `rp`, `user.name`, `user.displayName`, `authenticatorSelection`, `attestation` kept; `pubKeyCredParams` rebuilt `{type: 'public-key', alg}`; `excludeCredentials` via `toDescriptors` |
| `toRequestOptions(json)` | `:153-161` | `challenge` decoded; `timeout`, `rpId`, `userVerification` kept; `allowCredentials` via `toDescriptors` |
| `toDescriptors(items)` | `:163-175` | `{type: 'public-key', id: decoded, transports}`; `undefined` → `[]` |
| `toRegistration(credential, challenge, name)` | `:182-208` | requires `PublicKeyCredential` + `AuthenticatorAttestationResponse`, else `Error('No attestation returned by the authenticator')`; `{challenge, name, credential: {id, rawId, type, response: {clientDataJSON, attestationObject, transports: getTransports()}, clientExtensionResults}}` |
| `toAssertion(credential, challenge)` | `:214-240` | requires `AuthenticatorAssertionResponse`, else `Error('No assertion returned by the authenticator')`; `{challenge, credential: {id, rawId, type, response: {clientDataJSON, authenticatorData, signature, userHandle?}, clientExtensionResults}}` |
| `base64UrlDecode`, `base64UrlEncode` | `:242-262` | base64url without padding ↔ `ArrayBuffer` |

The contract matches `blackcube/webauthn`: `verifyRegistration()` takes `credential` (RegistrationResponseJSON), `AbstractPasskeyMiddleware` reads `{challenge, credential}` with `credential.id`.

## Refusals (measured, `test/webauthn.spec.ts`)

| Case | Rejected with |
|---|---|
| server status ≥ 400, body empty or JSON | `ApiRefusal` of `@blackcube/aurelia-api` ≥ 1.0.2 (`statusCode`) |
| authenticator without key for the site (login) | `DOMException` `NotAllowedError` |
| enrolment on an authenticator holding a key listed in `excludeCredentials` | `DOMException` `InvalidStateError` |
| credential of the wrong type | `Error` (`:203-205`, `:235-237`) |
