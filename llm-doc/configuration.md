# aurelia-webauthn — Configuration

## WebauthnConfiguration

`WebauthnConfiguration` (`src/index.ts:58`) is `createWebauthnConfiguration()` (`src/index.ts:37-56`), an `IRegistry`:

| Member | Lines | Does |
|---|---|---|
| `register(container)` | `src/index.ts:39-51` | gets `IWebauthnConfiguration`; if a callback was given, calls it with the options object; registers `WebauthnEnrolCustomAttribute` and `WebauthnLoginCustomAttribute` |
| `customize(callback)` | `src/index.ts:52-54` | answers a new registry whose `register()` calls `callback(options)`; the callback mutates the object it receives |

```typescript
au.register(ApiConfiguration, WebauthnConfiguration);
au.register(WebauthnConfiguration.customize((options) => {
    options.loginChallengeUrl = '/login/passkey/challenge';
    options.tokenUrl = '/login/passkey';
}));
```

`@blackcube/aurelia-api` is registered by the application (`ApiConfiguration`, its transports, `baseUrl`, codecs): this package does not register it.

## Options

`IWebauthnConfig` (`src/configure.ts:4-13`), defaults `WebauthnRoute` (`src/enums/webauthn.ts:2-7`, `src/configure.ts:22-27`):

| Option | Default | Read by |
|---|---|---|
| `enrolChallengeUrl` | `/account/passkeys/challenge` | `enrol()` |
| `enrolUrl` | `/account/passkeys` | `enrol()` |
| `loginChallengeUrl` | `/auth/passkeys/challenge` | `login()` |
| `tokenUrl` | `/auth/passkeys/token` | `login()` |

## IWebauthnConfiguration

`DI.createInterface('IWebauthnConfiguration', x => x.singleton(Configure))` (`src/configure.ts:16-19`): one `Configure` (`src/configure.ts:21-41`) for the container.

| Method | Lines | Does |
|---|---|---|
| `getConfig()` | `src/configure.ts:29-31` | the options object itself (not a copy) |
| `get(key)` | `src/configure.ts:33-35` | one option |
| `set(key, value)` | `src/configure.ts:37-40` | changes one option, answers the value |

The service reads the URLs at each ceremony (`urlOf()`, `src/services/webauthn-service.ts:124-130`): a `set()` applies to the next ceremony.
