import { DI, ILogger, IPlatform, resolve } from 'aurelia';
import { IApiService } from '@blackcube/aurelia-api';
import { IWebauthnConfiguration } from '../configure';
import type {
    IWebauthnAssertion,
    IWebauthnCreationOptions,
    IWebauthnCredentialDescriptor,
    IWebauthnRegistration,
    IWebauthnRequestOptions,
} from '../interfaces/webauthn';

export interface IWebauthnService extends WebauthnService {}
export const IWebauthnService = DI.createInterface<IWebauthnService>(
    'IWebauthnService',
    x => x.singleton(WebauthnService)
);

/**
 * The two ceremonies of the browser: enrol a passkey, sign in with it.
 *
 * The server speaks JSON, the browser API speaks binary. The native options are BUILT from what the server answered,
 * the answer itself is never modified: a field turning from string to buffer on the way would lie about its type. The
 * bytes travel in base64url, the form the WebAuthn API imposes on JSON.
 *
 * The requests go through @blackcube/aurelia-api: the bearer and the CSRF header of the enrolment, which needs a
 * signed-in user, are set by the codecs of the application. A refusal of the server rejects with the ApiRefusal of
 * aurelia-api; an authenticator that gives nothing back rejects with the Error of the browser.
 */
export class WebauthnService {
    public constructor(
        protected readonly logger: ILogger = resolve(ILogger).scopeTo('WebauthnService'),
        protected readonly p: IPlatform = resolve(IPlatform),
        protected readonly apiService: IApiService = resolve(IApiService),
        protected readonly options: IWebauthnConfiguration = resolve(IWebauthnConfiguration),
    ) {
    }

    /**
     * True when the browser does WebAuthn with an authenticator able to verify its holder (fingerprint, face, code).
     */
    public isAvailable(): Promise<boolean> {
        let available: Promise<boolean> = Promise.resolve(false);

        if (this.p.window.PublicKeyCredential !== undefined) {
            available = this.p.window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
                .then((platformAvailable: boolean) => {
                    this.logger.debug(platformAvailable === true
                        ? 'WebAuthn supported, platform authenticator supported'
                        : 'WebAuthn supported, platform authenticator not supported');
                    return platformAvailable;
                })
                .catch(() => {
                    this.logger.debug('WebAuthn check failed');
                    return false;
                });
        } else {
            this.logger.debug('WebAuthn not supported');
        }

        return available;
    }

    /**
     * Enrols a key for the signed-in user: a challenge is asked, the authenticator makes a key, the server verifies it
     * and keeps it under the given name. Resolves with the answer of the enrolment route.
     */
    public enrol<T = unknown>(name: string = '', challengeUrl: string = '', enrolUrl: string = ''): Promise<T> {
        let challenge = '';

        return this.apiService.url(this.urlOf(challengeUrl, 'enrolChallengeUrl')).toJson().post<IWebauthnCreationOptions>()
            .then((response) => {
                challenge = response.body.challenge;
                return this.p.window.navigator.credentials.create({
                    publicKey: this.toCreationOptions(response.body),
                });
            })
            .then((credential: Credential | null) => {
                return this.apiService.url(this.urlOf(enrolUrl, 'enrolUrl'))
                    .fromJson(this.toRegistration(credential, challenge, name))
                    .toJson()
                    .post<T>();
            })
            .then((response) => {
                return response.body;
            })
            .catch((error: unknown) => {
                this.logger.error('Enrolment failed', error);
                throw error;
            });
    }

    /**
     * Signs in with a key: the authenticator signs a challenge, the server exchanges the signature for what the
     * application gives after a login (a token, a session). Resolves with the answer of the token route.
     */
    public login<T = unknown>(challengeUrl: string = '', tokenUrl: string = ''): Promise<T> {
        let challenge = '';

        return this.apiService.url(this.urlOf(challengeUrl, 'loginChallengeUrl')).toJson().post<IWebauthnRequestOptions>()
            .then((response) => {
                challenge = response.body.challenge;
                return this.p.window.navigator.credentials.get({
                    publicKey: this.toRequestOptions(response.body),
                });
            })
            .then((credential: Credential | null) => {
                return this.apiService.url(this.urlOf(tokenUrl, 'tokenUrl'))
                    .fromJson(this.toAssertion(credential, challenge))
                    .toJson()
                    .post<T>();
            })
            .then((response) => {
                return response.body;
            })
            .catch((error: unknown) => {
                this.logger.error('Login failed', error);
                throw error;
            });
    }

    /**
     * The URL given, else the one of the configuration.
     */
    protected urlOf(url: string, configKey: 'enrolChallengeUrl' | 'enrolUrl' | 'loginChallengeUrl' | 'tokenUrl'): string {
        let resolvedUrl = this.options.get(configKey);
        if (url !== '') {
            resolvedUrl = url;
        }
        return resolvedUrl;
    }

    protected toCreationOptions(json: IWebauthnCreationOptions): PublicKeyCredentialCreationOptions {
        return {
            challenge: this.base64UrlDecode(json.challenge),
            timeout: json.timeout,
            extensions: json.extensions,
            rp: json.rp,
            user: {
                id: this.base64UrlDecode(json.user.id),
                name: json.user.name,
                displayName: json.user.displayName,
            },
            pubKeyCredParams: json.pubKeyCredParams.map((parameter) => ({
                type: 'public-key',
                alg: parameter.alg,
            })),
            authenticatorSelection: json.authenticatorSelection,
            attestation: json.attestation,
            excludeCredentials: this.toDescriptors(json.excludeCredentials),
        };
    }

    protected toRequestOptions(json: IWebauthnRequestOptions): PublicKeyCredentialRequestOptions {
        return {
            challenge: this.base64UrlDecode(json.challenge),
            timeout: json.timeout,
            rpId: json.rpId,
            allowCredentials: this.toDescriptors(json.allowCredentials),
            userVerification: json.userVerification,
        };
    }

    protected toDescriptors(items?: IWebauthnCredentialDescriptor[]): PublicKeyCredentialDescriptor[] {
        let descriptors: PublicKeyCredentialDescriptor[] = [];

        if (items !== undefined) {
            descriptors = items.map((item) => ({
                type: 'public-key',
                id: this.base64UrlDecode(item.id),
                transports: item.transports as AuthenticatorTransport[] | undefined,
            }));
        }

        return descriptors;
    }

    /**
     * What goes back to the server after an enrolment, with the challenge as it was issued. The type check is not
     * decorative: credentials.create() promises any credential, and only an attestation response carries the object
     * to verify.
     */
    protected toRegistration(credential: Credential | null, challenge: string, name: string): IWebauthnRegistration {
        let registration: IWebauthnRegistration | null = null;

        if (credential instanceof PublicKeyCredential && credential.response instanceof AuthenticatorAttestationResponse) {
            registration = {
                challenge,
                name,
                credential: {
                    id: credential.id,
                    rawId: this.base64UrlEncode(credential.rawId),
                    type: 'public-key',
                    response: {
                        clientDataJSON: this.base64UrlEncode(credential.response.clientDataJSON),
                        attestationObject: this.base64UrlEncode(credential.response.attestationObject),
                        transports: credential.response.getTransports(),
                    },
                    clientExtensionResults: credential.getClientExtensionResults(),
                },
            };
        }

        if (registration === null) {
            throw new Error('No attestation returned by the authenticator');
        }

        return registration;
    }

    /**
     * What goes back to the server for a login: the signature of the challenge, and the challenge as it was issued,
     * which the server compares with its own copy.
     */
    protected toAssertion(credential: Credential | null, challenge: string): IWebauthnAssertion {
        let assertion: IWebauthnAssertion | null = null;

        if (credential instanceof PublicKeyCredential && credential.response instanceof AuthenticatorAssertionResponse) {
            assertion = {
                challenge,
                credential: {
                    id: credential.id,
                    rawId: this.base64UrlEncode(credential.rawId),
                    type: 'public-key',
                    response: {
                        clientDataJSON: this.base64UrlEncode(credential.response.clientDataJSON),
                        authenticatorData: this.base64UrlEncode(credential.response.authenticatorData),
                        signature: this.base64UrlEncode(credential.response.signature),
                        userHandle: credential.response.userHandle === null ? undefined : this.base64UrlEncode(credential.response.userHandle),
                    },
                    clientExtensionResults: credential.getClientExtensionResults(),
                },
            };
        }

        if (assertion === null) {
            throw new Error('No assertion returned by the authenticator');
        }

        return assertion;
    }

    protected base64UrlDecode(input: string): ArrayBuffer {
        const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
        const padding = base64.length % 4;
        const padded = padding > 0 ? base64 + '='.repeat(4 - padding) : base64;
        const binary = atob(padded);
        const bytes = new Uint8Array(binary.length);
        for (let index = 0; index < binary.length; index++) {
            bytes[index] = binary.charCodeAt(index);
        }
        return bytes.buffer;
    }

    protected base64UrlEncode(buffer: ArrayBuffer): string {
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let index = 0; index < bytes.length; index++) {
            binary += String.fromCharCode(bytes[index]);
        }
        const base64 = btoa(binary);
        return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
    }
}
