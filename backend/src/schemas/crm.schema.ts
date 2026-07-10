import { z } from 'zod';

export const AIRecordSchema = z.object({
  created_at: z.string().default(''),
  name: z.string().default(''),
  email: z.string().default(''),
  country_code: z.string().default(''),
  mobile_without_country_code: z.string().default(''),
  company: z.string().default(''),
  city: z.string().default(''),
  state: z.string().default(''),
  country: z.string().default(''),
  lead_owner: z.string().default(''),
  crm_status: z
    .enum(['GOOD_LEAD_FOLLOW_UP', 'DID_NOT_CONNECT', 'BAD_LEAD', 'SALE_DONE'])
    .or(z.literal(''))
    .default(''),
  crm_note: z.string().default(''),
  data_source: z
    .enum(['leads_on_demand', 'meridian_tower', 'eden_park', 'varah_swamy', 'sarjapur_plots'])
    .or(z.literal(''))
    .default(''),
  possession_time: z.string().default(''),
  description: z.string().default(''),
  skip: z.boolean().optional().default(false),
  _confidence: z.number().optional(),
});

export const AIResponseSchema = z.object({
  records: z.array(AIRecordSchema),
});
