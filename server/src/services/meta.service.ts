import { AREAS, ORDER_STATUSES, SIZES } from '../config/constants.js';
import { env, isGoogleOAuthEnabled } from '../config/env.js';
import { PRICING } from './pricing.service.js';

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
