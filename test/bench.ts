import Aurelia, { IPlatform, type IAppRoot, type IContainer } from 'aurelia';
import { cdp } from 'vitest/browser';
import { ApiConfiguration } from '@blackcube/aurelia-api';
import { WebauthnConfiguration } from '../src/index';

/**
 * The bench of the ceremonies: a page enhanced by Aurelia as an application does — @blackcube/aurelia-api pointed at
 * the PHP server of the tests, WebauthnConfiguration with its default routes — and the virtual authenticator of
 * Chromium, which answers navigator.credentials like a platform authenticator that verifies its holder.
 */

/** A page mounted: its host, its container, its platform; `stop()` deactivates it and removes it. */
export interface IMounted {
    host: HTMLElement;
    container: IContainer;
    platform: IPlatform;
    query<T extends Element = HTMLElement>(selector: string): T;
    stop(): Promise<void>;
}

export function mount(server: string, markup: string = ''): Promise<IMounted> {
    const au = new Aurelia();
    au.register(
        ApiConfiguration.customize((config) => {
            config.baseUrl = server;
        }),
        WebauthnConfiguration
    );
    const platform = au.container.get(IPlatform);
    const host = platform.document.createElement('div');
    host.innerHTML = markup;
    platform.document.body.appendChild(host);

    return Promise.resolve(au.enhance({ host, component: {} })).then((root: IAppRoot) => {
        return {
            host,
            container: au.container,
            platform,
            query<T extends Element = HTMLElement>(selector: string): T {
                const found = host.querySelector<T>(selector);
                if (found === null) {
                    throw new Error(`Nothing matches ${selector}`);
                }
                return found;
            },
            stop(): Promise<void> {
                return Promise.resolve(root.deactivate()).then(() => {
                    host.remove();
                });
            },
        };
    });
}

/** Empties the keys and the challenges of the server. */
export function resetServer(server: string): Promise<void> {
    return fetch(`${server}/reset`, { method: 'POST' }).then(() => undefined);
}

/**
 * A virtual authenticator of the platform (internal, CTAP2, discoverable keys, user verified), added to the page;
 * resolves with its id, to remove it.
 */
export function addAuthenticator(): Promise<string> {
    const session = cdp();

    return session.send('WebAuthn.enable', { enableUI: false })
        .then(() => session.send('WebAuthn.addVirtualAuthenticator', {
            options: {
                protocol: 'ctap2',
                transport: 'internal',
                hasResidentKey: true,
                hasUserVerification: true,
                isUserVerified: true,
                automaticPresenceSimulation: true,
            },
        }))
        .then((added: { authenticatorId: string }) => added.authenticatorId);
}

export function removeAuthenticator(authenticatorId: string): Promise<void> {
    return cdp().send('WebAuthn.removeVirtualAuthenticator', { authenticatorId }).then(() => undefined);
}

/** The next event of that name dispatched on the element. */
export function nextEvent(element: Element, eventName: string): Promise<CustomEvent> {
    return new Promise<CustomEvent>((resolve) => {
        element.addEventListener(eventName, (event: Event) => {
            resolve(event as CustomEvent);
        }, { once: true });
    });
}
