# aurelia-webauthn — Attributes

## Markup

```html
<button type="button" webauthn-enrol.bind="passkeyName" webauthn-done.trigger="onEnrolled($event)">Add a passkey</button>
<button type="button" webauthn-login webauthn-done.trigger="onSignedIn($event)" webauthn-failed.trigger="onFailed($event)">Sign in</button>
<button type="button" webauthn-login="challenge-url: /admin/passkeys/challenge; token-url: /admin/passkeys/token">…</button>
```

| Class | Name | Bindables | `ceremony()` |
|---|---|---|---|
| `WebauthnEnrolCustomAttribute` (`src/attributes/webauthn-enrol.ts:11`) | `webauthn-enrol`, default property `name` (`:10`) | `name`, `challengeUrl`, `enrolUrl`, all `''` (`:12-14`) | `enrol(name, challengeUrl, enrolUrl)` (`:16-18`) |
| `WebauthnLoginCustomAttribute` (`src/attributes/webauthn-login.ts:11`) | `webauthn-login` (`:10`) | `challengeUrl`, `tokenUrl`, `''` (`:12-13`) | `login(challengeUrl, tokenUrl)` (`:15-17`) |

Both registered by `WebauthnConfiguration` (`src/index.ts:47-50`).

## AbstractWebauthnAttribute (`src/attributes/abstract-webauthn-attribute.ts:13`)

| Member | Lines | Does |
|---|---|---|
| constructor | `:14-19` | `resolve()` of `ILogger` (scope `webauthn-attribute`), `INode` (the element), `IWebauthnService`; `protected readonly` |
| `attaching()` | `:21-29` | `isAvailable()`; `false` → `element.remove()` |
| `attached()` | `:31-33` | listens to `click` |
| `detaching()` | `:35-37` | removes the listener |
| `ceremony()` | `:43` | abstract: the promise of the answer of the server |
| `onClick` | `:45-58` | `preventDefault()`, `stopPropagation()`, `disabled`; `ceremony()` mapped to `[Done, answer]` or `[Failed, error]`; removes `disabled`, then dispatches |
| `dispatch(eventName, detail)` | `:60-65` | `new CustomEvent(eventName, {detail, bubbles: true})` on the element |

## Events

| Event | `detail` |
|---|---|
| `webauthn-done` (`WebauthnEvent.Done`) | the body answered by `enrolUrl` / `tokenUrl` |
| `webauthn-failed` (`WebauthnEvent.Failed`) | the rejection: `ApiRefusal`, `DOMException`, `Error` |

A listener of `webauthn-done` that throws does not dispatch `webauthn-failed`: the outcome is mapped before the dispatch.

## Measured (`test/webauthn.spec.ts`, Chromium virtual authenticator, `blackcube/webauthn` under PHP)

A click on `webauthn-enrol="Phone"` → `webauthn-done` with `detail.name` `Phone`, element enabled when the event arrives; a click on `webauthn-login` → `webauthn-done` with `detail.userId` 42; a key unknown to the server → `webauthn-failed` with an `ApiRefusal`; no virtual authenticator → `isAvailable()` false, both elements removed.
