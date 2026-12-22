# @blackcube/aurelia-webauthn

Browser side of Blackcube WebAuthn for Aurelia 2: the two passkey ceremonies — enrol a key, sign in with it — as a
service, and as two attributes that run them on a click. It shows nothing: the buttons, the messages and what happens
after a login are the application's. The requests go through `@blackcube/aurelia-api`, so the bearer and the CSRF
header of the application are set by its codecs.

Documentation: [docs/](docs/index.md) for developers, [llm-doc/](llm-doc/index.md) for LLMs — both shipped in the
package.

## Installation

```bash
npm install @blackcube/aurelia-webauthn
```

## Usage

```typescript
import Aurelia from 'aurelia';
import { ApiConfiguration } from '@blackcube/aurelia-api';
import { WebauthnConfiguration } from '@blackcube/aurelia-webauthn';

const au = new Aurelia();
au.register(ApiConfiguration, WebauthnConfiguration);
au.enhance({ host: document.body, component: {} });
```

```html
<button type="button" webauthn-login webauthn-done.trigger="onSignedIn($event)">Sign in with a passkey</button>
<button type="button" webauthn-enrol.bind="passkeyName" webauthn-done.trigger="onEnrolled($event)">Add a passkey</button>
```

| Topic | | |
|---|---|---|
| Attributes | `webauthn-enrol`, `webauthn-login`, their events | [docs/attributes.md](docs/attributes.md) |
| Service | `IWebauthnService`, for an application that runs the ceremonies itself | [docs/service.md](docs/service.md) |
| Configuration | the routes, `@blackcube/aurelia-api`, the server | [docs/installation.md](docs/installation.md) |

## Related packages

| Package | |
|---|---|
| [`blackcube/webauthn`](https://packagist.org/packages/blackcube/webauthn) ([GitHub](https://github.com/blackcubeio/webauthn)) | the options and the verification of the ceremonies in a Yii3 application |
| [`@blackcube/nestjs-webauthn`](https://www.npmjs.com/package/@blackcube/nestjs-webauthn) ([GitHub](https://github.com/blackcubeio/nestjs-webauthn)) | the options and the verification of the ceremonies in a NestJS application |
| [`axum-webauthn`](https://crates.io/crates/axum-webauthn) ([GitHub](https://github.com/blackcubeio/axum-webauthn)) | the options and the verification of the ceremonies in an axum application |

## License

BSD-3-Clause, see [LICENSE.md](LICENSE.md).
