import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { inject } from 'vitest';
import { userEvent } from 'vitest/browser';
import { ApiRefusal } from '@blackcube/aurelia-api';
import { IWebauthnService, WebauthnEvent } from '../src/index';
import { addAuthenticator, type IMounted, mount, nextEvent, removeAuthenticator, resetServer } from './bench';

/**
 * THE CEREMONIES, IN A BROWSER — the service and the two attributes against blackcube/webauthn (the PHP server of
 * the tests), with the virtual authenticator of Chromium: a key really made, really stored, really signed with. No
 * mock.
 */

const SERVER = inject('server');

/** The page and the authenticator of the test: removed after it. */
let mounted: IMounted | null = null;
let authenticatorId: string | null = null;

beforeEach(() => {
    return resetServer(SERVER);
});

afterEach(() => {
    let stopped = Promise.resolve();
    if (mounted !== null) {
        stopped = mounted.stop();
        mounted = null;
    }
    if (authenticatorId !== null) {
        const removedId = authenticatorId;
        authenticatorId = null;
        stopped = stopped.then(() => removeAuthenticator(removedId));
    }
    return stopped;
});

function withAuthenticator(markup: string = ''): Promise<IMounted> {
    return addAuthenticator()
        .then((addedId) => {
            authenticatorId = addedId;
            return mount(SERVER, markup);
        })
        .then((page) => {
            mounted = page;
            return page;
        });
}

describe('IWebauthnService', () => {
    it('enrols a key under its name, then signs in with it: the server answers its owner', () => {
        let enrolledId = '';

        return withAuthenticator().then((page) => {
            const webauthnService = page.container.get(IWebauthnService);

            return webauthnService.isAvailable()
                .then((available) => {
                    expect(available).toBe(true);
                    return webauthnService.enrol<{ id: string; name: string }>('Laptop');
                })
                .then((enrolled) => {
                    expect(enrolled.name).toBe('Laptop');
                    expect(enrolled.id).toMatch(/^[A-Za-z0-9_-]+$/);
                    enrolledId = enrolled.id;
                    return webauthnService.login<{ userId: number; passkeyId: string }>();
                })
                .then((signedIn) => {
                    expect(signedIn).toEqual({
                        userId: 42,
                        passkeyId: enrolledId,
                    });
                });
        });
    });

    it('a second enrolment on the same authenticator is refused by the browser: the key is in the excluded ones', () => {
        return withAuthenticator().then((page) => {
            const webauthnService = page.container.get(IWebauthnService);

            return webauthnService.enrol('First')
                .then(() => webauthnService.enrol('Second'))
                .then(
                    () => {
                        throw new Error('the second enrolment was accepted');
                    },
                    (error: unknown) => {
                        expect(error).toBeInstanceOf(DOMException);
                        expect((error as DOMException).name).toBe('InvalidStateError');
                    }
                );
        });
    });

    it('an authenticator without key for the site rejects the login with the NotAllowedError of the browser', () => {
        return withAuthenticator().then((page) => {
            const webauthnService = page.container.get(IWebauthnService);

            return webauthnService.login().then(
                () => {
                    throw new Error('the login was accepted');
                },
                (error: unknown) => {
                    expect(error).toBeInstanceOf(DOMException);
                    expect((error as DOMException).name).toBe('NotAllowedError');
                }
            );
        });
    });

    it('a key the server does not know is refused with the ApiRefusal of aurelia-api', () => {
        return withAuthenticator().then((page) => {
            const webauthnService = page.container.get(IWebauthnService);

            return webauthnService.enrol('Forgotten')
                .then(() => resetServer(SERVER))
                .then(() => webauthnService.login())
                .then(
                    () => {
                        throw new Error('the login was accepted');
                    },
                    (error: unknown) => {
                        expect(error).toBeInstanceOf(ApiRefusal);
                    }
                );
        });
    });
});

describe('webauthn-enrol and webauthn-login', () => {
    const MARKUP = '<button type="button" webauthn-enrol="Phone" data-test="enrol">Add</button>'
        + '<button type="button" webauthn-login data-test="login">Sign in</button>';

    it('a click enrols, a click signs in: the answers of the server are in the detail of webauthn-done', () => {
        return withAuthenticator(MARKUP).then((page) => {
            const enrolButton = page.query('[data-test=enrol]');
            const loginButton = page.query('[data-test=login]');
            const enrolled = nextEvent(enrolButton, WebauthnEvent.Done);

            return userEvent.click(enrolButton)
                .then(() => enrolled)
                .then((event) => {
                    expect(event.detail.name).toBe('Phone');
                    expect(enrolButton.hasAttribute('disabled')).toBe(false);
                    const signedIn = nextEvent(loginButton, WebauthnEvent.Done);
                    return userEvent.click(loginButton).then(() => signedIn);
                })
                .then((event) => {
                    expect(event.detail.userId).toBe(42);
                });
        });
    });

    it('without authenticator able to verify its holder, the elements are removed', () => {
        return mount(SERVER, MARKUP).then((page) => {
            mounted = page;
            const webauthnService = page.container.get(IWebauthnService);

            return webauthnService.isAvailable()
                .then((available) => {
                    expect(available).toBe(false);
                    expect(page.host.querySelector('[data-test=enrol]')).toBeNull();
                    expect(page.host.querySelector('[data-test=login]')).toBeNull();
                });
        });
    });

    it('a refused login dispatches webauthn-failed with the refusal', () => {
        return withAuthenticator(MARKUP).then((page) => {
            const webauthnService = page.container.get(IWebauthnService);
            const loginButton = page.query('[data-test=login]');

            return webauthnService.enrol('Forgotten')
                .then(() => resetServer(SERVER))
                .then(() => {
                    const failed = nextEvent(loginButton, WebauthnEvent.Failed);
                    return userEvent.click(loginButton).then(() => failed);
                })
                .then((event) => {
                    expect(event.detail).toBeInstanceOf(ApiRefusal);
                    expect(loginButton.hasAttribute('disabled')).toBe(false);
                });
        });
    });
});
