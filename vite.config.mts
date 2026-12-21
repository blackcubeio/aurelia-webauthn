import { defineConfig } from 'vite';
import aurelia from '@aurelia/vite-plugin';

/**
 * The WebAuthn service and attributes are a LIBRARY: Vite builds them in library mode with the Aurelia plugin, which
 * transforms the TC39 decorators (Vite leaves them as they are). One ESM bundle, `dist/index.es.js`; the declarations
 * are emitted by `tsc` beside it (`dist/types`, `package.json` → `build`).
 *
 * The framework stays EXTERNAL: the application brings its own `aurelia` and `@aurelia/*` — bundled here, there
 * would be two copies of each, and two Aurelia containers. `@blackcube/aurelia-api` stays external too: the
 * application configures it, and the requests of the ceremonies go through its codecs.
 */
export default defineConfig({
    plugins: [aurelia()],
    build: {
        target: 'esnext',
        emptyOutDir: true,
        sourcemap: true,
        lib: {
            entry: 'src/index.ts',
            formats: ['es'],
            fileName: 'index.es',
        },
        rollupOptions: {
            external: (id: string): boolean => {
                return id === 'aurelia' || id.startsWith('@aurelia/') || id === '@blackcube/aurelia-api';
            },
        },
    },
});
