import { http, HttpResponse } from 'msw/http';
import type { z } from 'zod';

import type { BusinessCheckResult as BusinessCheckStatus } from '@/schema/company';

import { businessCheckBody, companyNumberCheckBody } from '../schemas';

import { checkCompanyNumber, type CheckOutcome } from '../businessCheck';
import { api, readBody } from './utils';

type BusinessCheckInput = z.infer<typeof businessCheckBody>;

/** Korean business check in its original shape: UNAVAILABLE is reported as ERROR */
export type BusinessCheckResult = {
  result: BusinessCheckStatus;
  status: string | null;
  statusCode: string | null;
  closedAt: string | null;
  demo: boolean;
};

const toKoreanShape = (o: CheckOutcome): BusinessCheckResult => ({
  result: o.result === 'UNAVAILABLE' ? 'ERROR' : o.result,
  status: o.status,
  statusCode: o.statusCode,
  closedAt: o.closedAt,
  demo: o.demo,
});

/** Maps a mock Korean registration check to the legacy response, including ERROR for unavailable checks. */
export const checkBusinessNumber = async (input: BusinessCheckInput): Promise<BusinessCheckResult> =>
  toKoreanShape(
    await checkCompanyNumber({
      country: 'KR',
      number: input.businessNumber,
      representativeName: input.representativeName,
      openingDate: input.openingDate,
    }),
  );

/**
 * Handles mock business registration prechecks.
 *
 * @remarks
 * Replies use deterministic input rules and do not call external registries or enforce rate limits.
 */
export const businessNumberHandlers = [
  http.post(api('/companies/business-number/validate'), async ({ request }) => {
    const body = await readBody(request, businessCheckBody);
    if (body instanceof Response) return body;
    return HttpResponse.json(await checkBusinessNumber(body));
  }),
  http.post(api('/companies/number-check'), async ({ request }) => {
    const body = await readBody(request, companyNumberCheckBody);
    if (body instanceof Response) return body;
    return HttpResponse.json(await checkCompanyNumber(body));
  }),
];
