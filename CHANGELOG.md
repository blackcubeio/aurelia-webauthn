# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

## [2.0.1] - 2026-12-31

- `package.json` declares its keywords: `aurelia`, `aurelia2`, `webauthn`, `passkey`, `fido2`, `authentication`.
- The peer dependency `@blackcube/aurelia-api` is required in `^2.0`.

## [2.0.0] - 2026-12-22

- The peer dependency `@blackcube/aurelia-api` is `^2.0.0`.

## [1.0.0] - 2026-12-21

Initial release.

- `IWebauthnService`: `isAvailable()`, `enrol(name)` and `login()`, the two ceremonies of the browser against the JSON
  contract of `blackcube/webauthn` (options in, `{challenge, credential}` back, bytes in base64url), through
  `@blackcube/aurelia-api`.
- `webauthn-enrol` and `webauthn-login` attributes: the ceremony on a click, the element removed when the browser
  cannot do WebAuthn, disabled while it runs, the outcome dispatched as `webauthn-done` or `webauthn-failed`.
- `AbstractWebauthnAttribute`, to write another attribute on the same behavior.
- `WebauthnConfiguration`, with `customize()`: the four routes of the ceremonies.
- Tests in Chromium with its virtual authenticator, against `blackcube/webauthn` under PHP.
- Documentation: `docs/` for developers, `llm-doc/` for LLMs, shipped in the package.
