import { bindable, customAttribute } from 'aurelia';
import { AbstractWebauthnAttribute } from './abstract-webauthn-attribute';

/**
 * Enrols a passkey for the signed-in user when its element is clicked. The value of the attribute, when there is one,
 * is the name given to the key; the two URLs override the ones of the configuration.
 *
 *     <button webauthn-enrol.bind="passkeyName" webauthn-done.trigger="onEnrolled($event)">Add a passkey</button>
 */
@customAttribute({ name: 'webauthn-enrol', defaultProperty: 'name' })
export class WebauthnEnrolCustomAttribute extends AbstractWebauthnAttribute {
    @bindable() public name: string = '';
    @bindable() public challengeUrl: string = '';
    @bindable() public enrolUrl: string = '';

    protected ceremony(): Promise<unknown> {
        return this.webauthnService.enrol(this.name, this.challengeUrl, this.enrolUrl);
    }
}
