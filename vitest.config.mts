import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import aurelia from '@aurelia/vite-plugin';

/**
 * The tests run IN A BROWSER (Chromium, by Playwright), with the virtual authenticator of Chromium (DevTools protocol):
 * the real navigator.credentials, the real fetch — against a real server, blackcube/webauthn under PHP, started by
 * `test/global-setup.ts`. The Aurelia plugin transforms the decorators, as the build does. The development builds of
 * Aurelia are optimized before the tests start, or Vite would discover them during the run and reload the page under
 * the tests. No mock.
 */
export default defineConfig({
    plugins: [aurelia()],
    optimizeDeps: {
        include: [
            'aurelia/development',
            '@aurelia/kernel/development',
            '@aurelia/metadata/development',
            '@aurelia/runtime-html/development',
        ],
    },
    test: {
        include: ['test/**/*.spec.ts'],
        globalSetup: ['test/global-setup.ts'],
        browser: {
            enabled: true,
            provider: playwright(),
            headless: true,
            instances: [
                { browser: 'chromium' },
            ],
        },
    },
});
