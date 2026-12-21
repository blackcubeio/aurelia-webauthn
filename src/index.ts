import { IContainer, IRegistry } from 'aurelia';
import { type IWebauthnConfig, IWebauthnConfiguration } from './configure';
import { WebauthnEvent, WebauthnRoute } from './enums/webauthn';
import { IWebauthnService, WebauthnService } from './services/webauthn-service';
import { AbstractWebauthnAttribute } from './attributes/abstract-webauthn-attribute';
import { WebauthnEnrolCustomAttribute } from './attributes/webauthn-enrol';
import { WebauthnLoginCustomAttribute } from './attributes/webauthn-login';
import type {
    IWebauthnAssertion,
    IWebauthnCreationOptions,
    IWebauthnCredentialDescriptor,
    IWebauthnRegistration,
    IWebauthnRequestOptions,
} from './interfaces/webauthn';

export {
    WebauthnEvent,
    WebauthnRoute,
    IWebauthnConfiguration,
    IWebauthnService,
    WebauthnService,
    AbstractWebauthnAttribute,
    WebauthnEnrolCustomAttribute,
    WebauthnLoginCustomAttribute
};

/** The interfaces: named apart, as a bundler transpiling file by file cannot tell them from the values. */
export type {
    IWebauthnConfig,
    IWebauthnAssertion,
    IWebauthnCreationOptions,
    IWebauthnCredentialDescriptor,
    IWebauthnRegistration,
    IWebauthnRequestOptions
};

function createWebauthnConfiguration(optionsCallback?: (options: IWebauthnConfig) => void) {
    return {
        register(container: IContainer) {
            const configClass = container.get(IWebauthnConfiguration);

            if (optionsCallback !== undefined) {
                const options = configClass.getConfig();
                optionsCallback(options);
            }

            return container.register(
                WebauthnEnrolCustomAttribute as unknown as IRegistry,
                WebauthnLoginCustomAttribute as unknown as IRegistry
            );
        },
        customize(callback: (options: IWebauthnConfig) => void) {
            return createWebauthnConfiguration(callback);
        }
    };
}

export const WebauthnConfiguration = createWebauthnConfiguration();
