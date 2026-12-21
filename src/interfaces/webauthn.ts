/**
 * The JSON contract of the ceremonies, as the server answers it and expects it back (blackcube/webauthn): the
 * structures of the browser API, with the binary fields in base64url without padding, the only form that crosses JSON.
 */

/** A key named to the browser: to leave out of an enrolment, or to offer to a login. */
export interface IWebauthnCredentialDescriptor {
    type?: 'public-key';
    id: string;
    transports?: string[];
}

/** The options of an ENROLMENT, answered by the enrolment challenge route: what navigator.credentials.create() takes. */
export interface IWebauthnCreationOptions {
    challenge: string;
    timeout?: number;
    extensions?: AuthenticationExtensionsClientInputs;
    rp: {
        id?: string;
        name: string;
    };
    user: {
        id: string;
        name: string;
        displayName: string;
    };
    pubKeyCredParams: {
        type: 'public-key';
        alg: number;
    }[];
    authenticatorSelection?: AuthenticatorSelectionCriteria;
    attestation?: AttestationConveyancePreference;
    excludeCredentials?: IWebauthnCredentialDescriptor[];
}

/** The options of a LOGIN, answered by the login challenge route: what navigator.credentials.get() takes. */
export interface IWebauthnRequestOptions {
    challenge: string;
    timeout?: number;
    rpId?: string;
    allowCredentials?: IWebauthnCredentialDescriptor[];
    userVerification?: UserVerificationRequirement;
}

/** What the authenticator returned at an ENROLMENT, posted to the enrolment route with the challenge and the name. */
export interface IWebauthnRegistration {
    challenge: string;
    name: string;
    credential: {
        id: string;
        rawId: string;
        type: 'public-key';
        response: {
            clientDataJSON: string;
            attestationObject: string;
            transports: string[];
        };
        clientExtensionResults: AuthenticationExtensionsClientOutputs;
    };
}

/** What the authenticator signed at a LOGIN, posted to the token route with the challenge. */
export interface IWebauthnAssertion {
    challenge: string;
    credential: {
        id: string;
        rawId: string;
        type: 'public-key';
        response: {
            clientDataJSON: string;
            authenticatorData: string;
            signature: string;
            userHandle?: string;
        };
        clientExtensionResults: AuthenticationExtensionsClientOutputs;
    };
}
