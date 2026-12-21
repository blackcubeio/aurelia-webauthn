import { bindable, customAttribute } from 'aurelia';
import { AbstractWebauthnAttribute } from './abstract-webauthn-attribute';

/**
 * Signs in with a passkey when its element is clicked; the answer of the token route (a token, a session) is in the
 * detail of webauthn-done. The two URLs override the ones of the configuration.
 *
 *     <button webauthn-login webauthn-done.trigger="onSignedIn($event)">Sign in with a passkey</button>
 */
@customAttribute({ name: 'webauthn-login' })
export class WebauthnLoginCustomAttribute extends AbstractWebauthnAttribute {
    @bindable() public challengeUrl: string = '';
    @bindable() public tokenUrl: string = '';

    protected ceremony(): Promise<unknown> {
        return this.webauthnService.login(this.challengeUrl, this.tokenUrl);
    }
}
