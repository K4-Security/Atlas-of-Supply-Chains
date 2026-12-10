import type { NextConfig } from "next";

// /api is answered by the mock API in src/app/api with the read-only demo data in public/mock-db.
const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    instantInsights: {
      validationLevel: "manual-warning",
    },
  },
};

export default nextConfig;
