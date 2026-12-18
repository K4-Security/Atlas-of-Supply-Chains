import type { LinkTarget } from '@/shared/config/linkTarget';
import type {
  ConnectionRoute,
  ConnectionStatus,
  ConnectionType,
  Disclosure,
  RejectionKind,
} from '@/constants/connection';
import type {
  IdentifierItem,
  IdentifierItemResult,
  IdentifierRunStatus,
  IdentifierStatus,
  IdentifierTrigger,
} from '@/constants/identifier';
import type { NotificationKind } from '@/constants/notification';
import type { DataMethod, DataStatus, ExtensionStatus, RequestStatus, SampleDataItem } from '@/constants/onboarding';
import type { CompanyRole } from '@/schema/auth';
import type { ChatStatus } from '@/schema/chat';
import type { BusinessCheckResult } from '@/schema/company';

/** A company row also represents a login when credentials are present.
 * In the fixtures, only the K4SECURITY demo company can sign in. */
export type MockCompany = {
  id: string;
  email: string | null;
  password: string | null;
  name: string;
  roles: CompanyRole[];
  identifierStatus: IdentifierStatus;
  businessNumber?: string;
  country?: string;
  address?: string;
  addressDetail?: string;
  representativeName?: string;
  openingDate?: string;
  businessCheck?: { result: BusinessCheckResult; status: string | null; checkedAt: string };
  /** Stored identifier values; `vlei` is the LEI the stored vLEI credential proves. */
  identifiers: { lei?: string; did?: string; gln?: string; vlei?: string };
  identifierItems: Record<IdentifierItem, MockIdentifierItem>;
  identifierSettleAt?: number;
  invitedByCompanyId?: string;
  identifierHistory: MockIdentifierRun[];
  /** The stored vLEI credential (the VLEI identifier item); set at sign-up or on the identity verification page. */
  vlei?: MockVlei;
  disclosure?: Disclosure;
  registeredAt: string;
};

export type MockVlei = { credential: string; fileName: string | null };

export type MockIdentifierRun = {
  id: string;
  trigger: IdentifierTrigger;
  items: IdentifierItem[];
  status: IdentifierRunStatus;
  failed: { item: IdentifierItem; reason: string }[];
  requestedAt: string;
  settledAt?: string;
};

export type MockIdentifierItem = {
  result: IdentifierItemResult;
  reason?: string;
  expiresAt?: string;
};

export type MockNotification = {
  id: string;
  recipientCompanyId: string;
  kind: NotificationKind;
  subjectCompanyId: string;
  subjectName?: string;
  result?: string;
  target?: LinkTarget;
  read: boolean;
  createdAt: string;
};

export type MockConnection = {
  id: string;
  requesterId: string;
  receiverId: string;
  status: ConnectionStatus;
  type?: ConnectionType;
  origin?: Extract<ConnectionRoute, 'INVITE'>;
  message?: string;
  otherType?: string;
  resubmissionCount?: number;
  createdAt: string;
  decidedAt?: string;
  decision?: { kind: RejectionKind; reason: string; message?: string };
  disconnectedAt?: string;
  disconnectedBy?: string;
};

/** Stored supplier item. The optional submitted snapshot is the value visible to the requester. */
export type MockDataItem = {
  id: string;
  name: string;
  sampleCode?: SampleDataItem;
  guideUrl?: string;
  required: boolean;
  status: DataStatus;
  method?: DataMethod;
  value?: string;
  reason?: string;
  updatedAt?: string;
  resubmissionCount?: number;
  submitted?: MockSubmittedValue;
};
/** Supplier item snapshot exposed to the requester after submission. */
export type MockSubmittedValue = Pick<
  MockDataItem,
  'status' | 'method' | 'value' | 'reason' | 'updatedAt' | 'resubmissionCount'
>;

/** Process-local request record linking requester and supplier IDs to their items and submission state. */
export type MockDataRequest = {
  id: string;
  requesterId: string;
  supplierId: string;
  items: MockDataItem[];
  dueDate: string;
  message?: string;
  createdAt: string;
  status: RequestStatus;
  approvedAt?: string;
  cancelledAt?: string;
  submittedAt?: string;
  returned?: { reason: string; at: string };
  extension?: {
    until: string;
    reason: string;
    status: ExtensionStatus;
    requestedAt: string;
    decidedAt?: string;
    rejectReason?: string;
  };
};

export type MockInvite = {
  code: string;
  inviterCompanyId: string;
  createdAt: string;
};

/** A company pair shares one room. Both participants resolve it through the same sorted pair key. */
export type MockConversation = {
  id: string;
  pairKey: string;
  companyIds: [string, string];
  createdAt: string;
  lastReadMessageId: Record<string, string>;
  /** CLOSED stops new messages for both companies; closedAt and closedBy are set only while CLOSED. */
  status: ChatStatus;
  closedAt: string | null;
  closedBy: string | null;
};

export type MockMessage = {
  id: string;
  conversationId: string;
  senderCompanyId: string;
  body: string;
  createdAt: string;
};

/** Process-local mock tables and sessions. Seed files are read-only. */
export type MockDb = {
  sessions: Map<string, { companyId: string; startedAt: number; expiresAt: number }>;
  /** Operator sessions, kept apart from company sessions and never tied to a company row. */
  adminSessions: Map<string, { loginId: string; startedAt: number; expiresAt: number }>;
  companies: MockCompany[];
  connections: MockConnection[];
  invites: MockInvite[];
  notifications: MockNotification[];
  dataRequests: MockDataRequest[];
  conversations: MockConversation[];
  messages: MockMessage[];
  withdrawn?: Record<string, string>;
};

/** Builds an order-independent key so both companies resolve to the same conversation. */
export const chatPairKey = (a: string, b: string) => [a, b].sort().join(':');
