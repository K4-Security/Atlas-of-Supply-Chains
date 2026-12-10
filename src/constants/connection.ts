/** A stored connection's status; NOT_CONNECTED exists only in views of a company pair without one. */
export const CONNECTION_STATUS = ['REQUESTED', 'CONNECTED', 'REJECTED'] as const;
export type ConnectionStatus = (typeof CONNECTION_STATUS)[number];

export const SUPPLY_STATUS = ['NOT_CONNECTED', ...CONNECTION_STATUS] as const;
/** Relationship status exposed in list and supply views, including the absence of a connection. */
export type SupplyStatus = (typeof SUPPLY_STATUS)[number];

export const CONNECTION_DIRECTION = ['SENT', 'RECEIVED'] as const;
export type ConnectionDirection = (typeof CONNECTION_DIRECTION)[number];

export const CONNECTION_ROUTE = ['INVITE', 'REQUEST'] as const;
export type ConnectionRoute = (typeof CONNECTION_ROUTE)[number];

export const CONNECTION_TYPE = ['SUPPLY_PARTNER', 'PURCHASING', 'TECHNICAL', 'OTHER'] as const;
export type ConnectionType = (typeof CONNECTION_TYPE)[number];

export const PARTNER_RELATION = ['SUPPLIER', 'CUSTOMER'] as const;
export type PartnerRelation = (typeof PARTNER_RELATION)[number];

export const DISCLOSURE = ['ALLOW', 'DENY'] as const;
export type Disclosure = (typeof DISCLOSURE)[number];

export const REJECTION_KIND = ['NEEDS_INFO', 'REJECTED'] as const;
/** Distinguishes final rejection from a request for more information. */
export type RejectionKind = (typeof REJECTION_KIND)[number];

export const REJECTION_REASON = {
  NEEDS_INFO: ['INSUFFICIENT_INFO', 'OTHER'],
  REJECTED: ['NOT_RELEVANT', 'DUPLICATE', 'OTHER'],
} as const satisfies Record<RejectionKind, readonly string[]>;
