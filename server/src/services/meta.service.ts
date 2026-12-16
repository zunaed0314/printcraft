import { AREAS, ORDER_STATUSES, SIZES } from '../config/constants.js';
import { env, isGoogleOAuthEnabled } from '../config/env.js';
import { PRICING } from './pricing.service.js';

/** Static reference data the client needs (dropdown values, pricing rules, auth capabilities). */
export const getMeta = () => ({
  areas: AREAS,
  sizes: SIZES,
  orderStatuses: ORDER_STATUSES,
  pricing: PRICING,
  maxUploadMb: env.MAX_UPLOAD_MB,
  auth: {
    googleOAuthEnabled: isGoogleOAuthEnabled,
  },
});
