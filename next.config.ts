import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

// src/app/api forwards /api to the Go API when API_BACKEND_ORIGIN is set, otherwise the mock API answers it.
const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        // No script-src yet: it has to allow the Next.js inline scripts and the Kakao postcode script first.
        { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      ],
    },
  ],
  experimental: {
    instantInsights: {
      validationLevel: 'manual-warning',
    },
  },
};

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

export default withNextIntl(nextConfig);
