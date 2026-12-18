// Files served from public/; components refer to these instead of writing the paths.
// Width and height give next/image each image's aspect ratio; CSS sets the drawn size.

export const BRAND_LOGO = { src: '/logos/asc-logo.svg', width: 32, height: 32 } as const;

export const PARTNER_LOGOS = {
  dif: { src: '/logos/dif.png', width: 667, height: 226 },
  gleif: { src: '/logos/gleif.png', width: 200, height: 201 },
  gs1: { src: '/logos/gs1-korea.png', width: 95, height: 59 },
  godiddy: { src: '/logos/godiddy.svg', width: 200, height: 56 },
  k4: { src: '/logos/k4security.png', width: 798, height: 202 },
} as const;

export type PartnerKey = keyof typeof PARTNER_LOGOS;

export const INTRO_ART = {
  identity: '/intro/identity.svg',
  network: '/intro/network.svg',
  data: '/intro/data.svg',
} as const;
