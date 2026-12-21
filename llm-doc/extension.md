# aurelia-webauthn — Extension

The package is built to be extended: nothing is `final`, members are `protected`, the flow after a ceremony is the application's.

## Without changing the package

| Need | How |
|---|---|
| a session, a redirection, a toast after the ceremony | a listener of `webauthn-done` / `webauthn-failed` |
| other routes | `WebauthnConfiguration.customize()`, `IWebauthnConfiguration.set()`, or the bindables of the attribute |
| a flow of its own (a component, a wizard) | `IWebauthnService` |
| another attribute (hide instead of remove, other events, other URLs) | extend `AbstractWebauthnAttribute`: implement `ceremony()`, override `attaching()`, `onClick`, `dispatch()` |
| other options sent to the browser (`hints`, other extensions) | extend `WebauthnService`, override `toCreationOptions()` / `toRequestOptions()`, register it under `IWebauthnService` |
| the login over HTTP only (a session cookie) | extend `WebauthnService`, override `login()` with `withTransport(Transport.Http)` of `@blackcube/aurelia-api` |

## Changing the package

In this order:

1. A change of the JSON contract (option fields, bodies `{challenge, name, credential}` / `{challenge, credential}`, base64url) is made on the server side (`blackcube/webauthn`) first; this package follows.
2. Change `src/`.
3. `npm test`: every ceremony of `test/webauthn.spec.ts` against `blackcube/webauthn`, in Chromium.
4. Document it in the page of `docs/` and the part of `llm-doc/` it belongs to, and in `README.md` if the table of topics changes.

Conventions of the existing code to copy: `resolve()` in default constructor parameters, `then/catch` (no `async/await`), DOM through `IPlatform`, arrow functions for listeners, one exit per method, explicit comparisons (`=== true`, `!== undefined`), an enum for a finite set of values, `protected` members.

## Not extensible

| Element | Reason |
|---|---|
| base64url without padding | the server decodes it, both ways |
| the challenge posted back as issued | the server compares it with its own copy, taken once |
| the options come from the server | the browser never builds a challenge, an `rpId` or a user |
