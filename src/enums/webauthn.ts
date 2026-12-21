/** The routes of the application the ceremonies call by default: the ones the documentation of blackcube/webauthn uses */
export enum WebauthnRoute {
    EnrolChallenge = '/account/passkeys/challenge',
    Enrol = '/account/passkeys',
    LoginChallenge = '/auth/passkeys/challenge',
    Token = '/auth/passkeys/token',
}

/** The events the attributes dispatch on their element: the answer of the server, or the reason of the failure */
export enum WebauthnEvent {
    Done = 'webauthn-done',
    Failed = 'webauthn-failed',
}
