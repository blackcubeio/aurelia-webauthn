# Documentation — @blackcube/aurelia-webauthn

A passkey is a key pair kept by an authenticator of the user (the fingerprint reader of a laptop, a phone, a security
key). The server keeps the public key; to sign in, the authenticator signs a challenge drawn by the server, and the
server checks the signature. No password crosses the network.

This package is the browser side for Aurelia 2: it asks the options of a ceremony, hands them to the browser API
(`navigator.credentials`), and posts what the authenticator returned. The options and the verification are the
server's: `blackcube/webauthn` in a Yii3 application.

## What this package gives you

```
  the application (Yii3, blackcube/webauthn)                browser: webauthn-enrol / webauthn-login, or IWebauthnService

  ENROLMENT (signed-in user)
  POST /account/passkeys/challenge → creation options   ←   asked on a click
                                                             navigator.credentials.create(): the authenticator makes a key
  POST /account/passkeys  {challenge, name, credential} ←   posted; the answer of the server in webauthn-done

  LOGIN
  POST /auth/passkeys/challenge    → request options    ←   asked on a click
                                                             navigator.credentials.get(): the authenticator signs
  POST /auth/passkeys/token  {challenge, credential}    ←   posted; the token or session of the application in webauthn-done
```

## Contents

| File | Topic |
|---|---|
| [installation.md](installation.md) | Install, register, the routes, `@blackcube/aurelia-api`, the server side |
| [attributes.md](attributes.md) | `webauthn-enrol` and `webauthn-login`: the markup, the events, another attribute |
| [service.md](service.md) | `IWebauthnService`: the ceremonies from a component, the refusals |

## When to use what

| You want to… | Use |
|---|---|
| A "Sign in with a passkey" button | `webauthn-login`, and a listener of `webauthn-done` that keeps the token or the session |
| An "Add a passkey" button on the account page | `webauthn-enrol` (its value: the name of the key), and a listener that reloads the list |
| A message when it fails | a listener of `webauthn-failed` |
| Other routes than the defaults | `WebauthnConfiguration.customize()`, or the URLs on the attribute |
| The ceremonies in your own component, your own flow | `IWebauthnService` |
| Another attribute on the same behavior | extend `AbstractWebauthnAttribute` |

## Conventions

- **Behavior only.** The attributes draw nothing; what follows a ceremony is the application's.
- **The server decides.** The options come from the server, the verification is the server's; the browser only
  translates JSON to binary and back.
- **Bytes in base64url.** Every binary field crosses JSON in base64url without padding, both ways.
- **The requests go through `@blackcube/aurelia-api`.** The bearer, the CSRF header and the refusals are those of the
  application's configuration.
