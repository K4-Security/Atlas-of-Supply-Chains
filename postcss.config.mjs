import { fileURLToPath } from 'node:url';

import widths from './src/shared/config/breakpoint-widths.json' with { type: 'json' };

const config = {
  plugins: {
    [fileURLToPath(new URL('./postcss-breakpoints.cjs', import.meta.url))]: { widths },
  },
};

export default config;
