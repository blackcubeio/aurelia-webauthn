# The attributes

Two attributes, set on a button or any clickable element. They draw nothing: a click runs the ceremony, and the
outcome is dispatched as an event on the element.

```html
<button type="button" webauthn-login webauthn-done.trigger="onSignedIn($event)" webauthn-failed.trigger="onFailed($event)">
    Sign in with a passkey
</button>

<button type="button" webauthn-enrol.bind="passkeyName" webauthn-done.trigger="onEnrolled($event)">
    Add a passkey
</button>
```

| Attribute | Value | Other bindables | Ceremony |
|---|---|---|---|
| `webauthn-enrol` | the name given to the key (`name`); empty, the server names it | `challenge-url`, `enrol-url` | `enrol(name)` |
| `webauthn-login` | — | `challenge-url`, `token-url` | `login()` |

The URLs override the ones of the configuration for this element only:

```html
<button type="button" webauthn-login="challenge-url: /admin/passkeys/challenge; token-url: /admin/passkeys/token">…</button>
```

## Events

| Event | `detail` | When |
|---|---|---|
| `webauthn-done` | the body of the answer of the server: the new key for an enrolment, the token or the session for a login | the server accepted |
| `webauthn-failed` | the error: the `ApiRefusal` of `@blackcube/aurelia-api` when the server refused, the `DOMException` of the browser when the user cancelled or the authenticator refused | anything else |

The names are `WebauthnEvent.Done` and `WebauthnEvent.Failed`. The events bubble.

```typescript
export class LoginPage {
    public onSignedIn(event: CustomEvent): void {
        this.session.start(event.detail);
    }

    public onFailed(event: CustomEvent): void {
        this.message = 'login.passkey.refused';
    }
}
```

## Behavior

- When the browser has no authenticator able to verify its holder, the element is removed from the page on attach.
- On a click, the element gets `disabled` until the ceremony ends; it is enabled again before the event is
  dispatched.
- The click does not reach the form around the element: its default action and its propagation are stopped.
- Nothing is retried: a new click starts a new ceremony, with a new challenge.

## Another attribute

`AbstractWebauthnAttribute` holds the behavior; an attribute of the application extends it and gives its ceremony:

```typescript
import { customAttribute } from 'aurelia';
import { AbstractWebauthnAttribute } from '@blackcube/aurelia-webauthn';

@customAttribute('admin-passkey-login')
export class AdminPasskeyLoginCustomAttribute extends AbstractWebauthnAttribute {
    protected ceremony(): Promise<unknown> {
        return this.webauthnService.login('/admin/passkeys/challenge', '/admin/passkeys/token');
    }
}
```

`attaching()`, `onClick` and `dispatch()` are protected: an attribute that hides its element instead of removing it,
or dispatches other events, overrides them.
