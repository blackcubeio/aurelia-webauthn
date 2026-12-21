# The service

`IWebauthnService` runs the two ceremonies. It is for an application that wants its own flow: a component that signs
in and routes, a wizard that enrols a key at the end of a sign-up.

```typescript
import { resolve } from 'aurelia';
import { IWebauthnService } from '@blackcube/aurelia-webauthn';

export class Login {
    private isPasskeyAvailable: boolean = false;

    public constructor(
        private readonly webauthnService: IWebauthnService = resolve(IWebauthnService),
        private readonly session: ISession = resolve(ISession),
    ) {
    }

    public attaching(): Promise<void> {
        return this.webauthnService.isAvailable()
            .then((available) => {
                this.isPasskeyAvailable = available;
            });
    }

    public onClickPasskey(event: Event): void {
        this.webauthnService.login<ISessionToken>()
            .then((token) => {
                this.session.start(token);
            })
            .catch((error: unknown) => {
                this.error = 'login.passkey.refused';
            });
    }
}
```

| Method | Resolves with | Requests |
|---|---|---|
| `isAvailable()` | `true` when the browser has an authenticator able to verify its holder | none |
| `enrol<T>(name?, challengeUrl?, enrolUrl?)` | the body of the answer of the enrolment route | `POST enrolChallengeUrl`, then `POST enrolUrl` with `{challenge, name, credential}` |
| `login<T>(challengeUrl?, tokenUrl?)` | the body of the answer of the token route | `POST loginChallengeUrl`, then `POST tokenUrl` with `{challenge, credential}` |

An empty or missing URL is the one of the configuration.

## Refusals

| Rejected with | When |
|---|---|
| `ApiRefusal` (`@blackcube/aurelia-api`) | the server answered a status of 400 or more: an expired or replayed challenge, a key it does not know, a signature it refused; a 401 without body too |
| `DOMException` `NotAllowedError` | the user cancelled, or the authenticator found no key for this site |
| `DOMException` `InvalidStateError` | an enrolment on an authenticator that already holds a key of the user (the server lists them in `excludeCredentials`) |
| `Error` | the authenticator answered something else than a key; the transport failed |

Each failure is also logged (`ILogger`, scope `WebauthnService`).

## The translation

The server speaks JSON, the browser API binary. The service builds the native options from the answer of the server
— the challenge, the user id and the ids of the listed keys decoded from base64url, every other field kept as it is,
`extensions` included — and encodes what the authenticator returned back to base64url: `rawId`, `clientDataJSON`,
`attestationObject` and the transports at an enrolment; `authenticatorData`, `signature` and `userHandle` at a login;
`clientExtensionResults` both times. The challenge is posted back as the server issued it.

## The configuration

`IWebauthnConfiguration` is the configuration the service reads, one for the application:

```typescript
const tokenUrl = resolve(IWebauthnConfiguration).get('tokenUrl');
```

`get(key)` answers an option, `set(key, value)` changes it, `getConfig()` answers all of them. The service reads the
URLs at each ceremony.
