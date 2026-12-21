import { ILogger, INode, resolve } from 'aurelia';
import { WebauthnEvent } from '../enums/webauthn';
import { IWebauthnService } from '../services/webauthn-service';

/**
 * A ceremony started by a click, without any markup of its own: the element is removed when the browser cannot do
 * WebAuthn, disabled while the ceremony runs, and receives the outcome as an event — webauthn-done with the answer
 * of the server in its detail, webauthn-failed with the error. What follows (a toast, a redirection, a reload of the
 * list) is the application's.
 *
 * An attribute of the application extends it to run another ceremony, or listens to the events of the two given here.
 */
export abstract class AbstractWebauthnAttribute {
    public constructor(
        protected readonly logger: ILogger = resolve(ILogger).scopeTo('webauthn-attribute'),
        protected readonly element: HTMLElement = resolve(INode) as HTMLElement,
        protected readonly webauthnService: IWebauthnService = resolve(IWebauthnService),
    ) {
    }

    public attaching(): void {
        this.webauthnService.isAvailable()
            .then((available: boolean) => {
                if (available === false) {
                    this.logger.debug('WebAuthn not available, element removed');
                    this.element.remove();
                }
            });
    }

    public attached(): void {
        this.element.addEventListener('click', this.onClick);
    }

    public detaching(): void {
        this.element.removeEventListener('click', this.onClick);
    }

    /**
     * The ceremony the click starts: its promise resolves with the answer of the server. The element is enabled again
     * before the event is dispatched, so that the listener finds it as the user will.
     */
    protected abstract ceremony(): Promise<unknown>;

    protected onClick = (event: Event): void => {
        event.preventDefault();
        event.stopPropagation();
        this.element.setAttribute('disabled', 'disabled');
        this.ceremony()
            .then(
                (answer: unknown): [WebauthnEvent, unknown] => [WebauthnEvent.Done, answer],
                (error: unknown): [WebauthnEvent, unknown] => [WebauthnEvent.Failed, error]
            )
            .then(([eventName, detail]: [WebauthnEvent, unknown]) => {
                this.element.removeAttribute('disabled');
                this.dispatch(eventName, detail);
            });
    };

    protected dispatch(eventName: WebauthnEvent, detail: unknown): void {
        this.element.dispatchEvent(new CustomEvent(eventName, {
            detail,
            bubbles: true,
        }));
    }
}
