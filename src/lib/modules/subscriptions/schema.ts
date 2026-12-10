import {
  InvoiceLineItemRequestSchema,
  InvoicePaymentMethodPreferenceRequestSchema,
} from "src/lib/modules/invoices/schema";
import type {
  InvoiceLineItemRequest,
  InvoicePaymentMethodPreferenceRequest,
} from "src/lib/modules/invoices/schema";
import { BillingPeriodSchema } from "src/lib/modules/prices/schema";
import type { BillingPeriod } from "src/lib/modules/prices/schema";
import { z } from "zod";

// ---------------------------------------------------------------------------
// Base types
// ---------------------------------------------------------------------------

export interface Subscription {
  clientId?: string;
  companyId?: string;
  createdAt: string;
  id: string;
  interval?: string;
  object: "subscription";
  /** @deprecated Use `clientId`/`companyId` instead. */
  recipientId?: string;
  status?: string;
  updatedAt?: string;
}

export const SubscriptionSchema: z.ZodType<Subscription> = z.object({
  clientId: z.string().optional(),
  companyId: z.string().optional(),
  createdAt: z.iso.datetime(),
  id: z.string(),
  interval: z.string().optional(),
  object: z.literal("subscription"),
  recipientId: z.string().optional(),
  status: z.string().optional(),
  updatedAt: z.iso.datetime().optional(),
});

// ---------------------------------------------------------------------------
// Response types
// ---------------------------------------------------------------------------

export const SubscriptionResponseSchema: z.ZodType<Subscription> = SubscriptionSchema;
export type SubscriptionResponse = Subscription;

export interface SubscriptionsResponse {
  data: Subscription[] | null;
  nextToken?: string;
}

export const SubscriptionsResponseSchema: z.ZodType<SubscriptionsResponse> = z.object({
  data: z.array(SubscriptionSchema).nullable(),
  nextToken: z.string().optional(),
});

// ---------------------------------------------------------------------------
// Request types
// ---------------------------------------------------------------------------

export type SubscriptionCollectionMethod = "chargeAutomatically" | "sendInvoice";

export const SubscriptionCollectionMethodSchema: z.ZodType<SubscriptionCollectionMethod> = z.enum([
  "sendInvoice",
  "chargeAutomatically",
]);

/**
 * Bill a client (`clientId`, plus `companyId` when the client belongs to more
 * than one company) or a company (`companyId` alone).
 */
export interface SubscriptionCreateRequest {
  clientId?: string;
  collectionMethod?: SubscriptionCollectionMethod;
  companyId?: string;
  currency?: string;
  daysUntilDue?: number;
  interval?: BillingPeriod;
  intervalCount?: number;
  /** Required unless `templateId` is set. */
  lineItems?: InvoiceLineItemRequest[];
  memo?: string;
  paymentMethodPreferences?: InvoicePaymentMethodPreferenceRequest[];
  /** @deprecated Use `clientId`/`companyId` instead. Must not be combined with them. */
  recipientId?: string;
  taxPercentage?: number;
  templateId?: string;
}

export const SubscriptionCreateRequestSchema: z.ZodType<SubscriptionCreateRequest> = z.object({
  clientId: z.string().optional(),
  collectionMethod: SubscriptionCollectionMethodSchema.optional(),
  companyId: z.string().optional(),
  currency: z.string().optional(),
  daysUntilDue: z.number().optional(),
  interval: BillingPeriodSchema.optional(),
  intervalCount: z.number().optional(),
  lineItems: z.array(InvoiceLineItemRequestSchema).optional(),
  memo: z.string().optional(),
  paymentMethodPreferences: z.array(InvoicePaymentMethodPreferenceRequestSchema).optional(),
  recipientId: z.string().optional(),
  taxPercentage: z.number().optional(),
  templateId: z.string().optional(),
});
