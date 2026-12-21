import { DI } from 'aurelia';
import { WebauthnRoute } from './enums/webauthn';

export interface IWebauthnConfig {
    /** Where the options of an enrolment are asked (signed-in user); an attribute can name its own */
    enrolChallengeUrl: string;
    /** Where the new key is posted, with its challenge and its name */
    enrolUrl: string;
    /** Where the options of a login are asked */
    loginChallengeUrl: string;
    /** Where the signed challenge is posted; its answer (token, session) is the application's */
    tokenUrl: string;
}

export interface IWebauthnConfiguration extends Configure {}
export const IWebauthnConfiguration = DI.createInterface<IWebauthnConfiguration>(
    'IWebauthnConfiguration',
    x => x.singleton(Configure)
);

export class Configure {
    protected _config: IWebauthnConfig = {
        enrolChallengeUrl: WebauthnRoute.EnrolChallenge,
        enrolUrl: WebauthnRoute.Enrol,
        loginChallengeUrl: WebauthnRoute.LoginChallenge,
        tokenUrl: WebauthnRoute.Token,
    };

    getConfig(): IWebauthnConfig {
        return this._config;
    }

    get<K extends keyof IWebauthnConfig>(key: K): IWebauthnConfig[K] {
        return this._config[key];
    }

    set<K extends keyof IWebauthnConfig>(key: K, val: IWebauthnConfig[K]): IWebauthnConfig[K] {
        this._config[key] = val;
        return val;
    }
}
