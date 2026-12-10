import { z } from "zod";

// ---------------------------------------------------------------------------
// Base types
// ---------------------------------------------------------------------------

/** One question in a submitted form, with the client's answer. */
export interface FormResponseQuestion {
  /** A string for text/date/email/currency questions, a string array for multiSelect, file names for fileUpload. */
  answer?: string | string[];
  attachmentUrls?: string[];
  description?: string;
  hasOtherOption?: boolean;
  isRequired?: boolean;
  multipleChoiceOptions?: (string | null)[];
  title?: string;
  type?: string;
}

export const FormResponseQuestionSchema: z.ZodType<FormResponseQuestion> = z.object({
  answer: z.union([z.string(), z.array(z.string())]).optional(),
  attachmentUrls: z.array(z.string()).optional(),
  description: z.string().optional(),
  hasOtherOption: z.boolean().optional(),
  isRequired: z.boolean().optional(),
  multipleChoiceOptions: z.array(z.string().nullable()).optional(),
  title: z.string().optional(),
  type: z.string().optional(),
});

export interface FormResponseFields {
  allowMultipleSubmissions?: boolean;
  formDescription?: string;
  formFieldIds?: string[] | null;
  /** Keyed by form field ID. */
  formFields?: Record<string, FormResponseQuestion> | null;
  formName?: string;
  status?: string;
  submissionDate?: string;
  visibility?: string;
}

export const FormResponseFieldsSchema: z.ZodType<FormResponseFields> = z.object({
  allowMultipleSubmissions: z.boolean().optional(),
  formDescription: z.string().optional(),
  formFieldIds: z.array(z.string()).nullable().optional(),
  formFields: z.record(z.string(), FormResponseQuestionSchema).nullable().optional(),
  formName: z.string().optional(),
  status: z.string().optional(),
  submissionDate: z.string().optional(),
  visibility: z.string().optional(),
});

export interface FormResponse {
  clientId?: string;
  companyId?: string;
  createdAt: string;
  /** The submitted answers and the form's details. */
  fields?: FormResponseFields;
  formId?: string;
  id: string;
  object: "formResponse";
  /** @deprecated The API reports status under `fields.status`. */
  status?: string;
  updatedAt?: string;
}

export const FormResponseSchema: z.ZodType<FormResponse> = z.object({
  clientId: z.string().optional(),
  companyId: z.string().optional(),
  createdAt: z.iso.datetime(),
  fields: FormResponseFieldsSchema.optional(),
  formId: z.string().optional(),
  id: z.string(),
  object: z.literal("formResponse"),
  status: z.string().optional(),
  updatedAt: z.iso.datetime().optional(),
});

// ---------------------------------------------------------------------------
// Response types
// ---------------------------------------------------------------------------

export const FormResponseItemResponseSchema: z.ZodType<FormResponse> = FormResponseSchema;
export type FormResponseItemResponse = FormResponse;

export interface FormResponsesResponse {
  data: FormResponse[] | null;
  nextToken?: string;
}

export const FormResponsesResponseSchema: z.ZodType<FormResponsesResponse> = z.object({
  data: z.array(FormResponseSchema).nullable(),
  nextToken: z.string().optional(),
});

// ---------------------------------------------------------------------------
// Request types
// ---------------------------------------------------------------------------

export interface FormResponseCreateRequest {
  clientId: string;
  companyId?: string;
  formId: string;
}

export const FormResponseCreateRequestSchema: z.ZodType<FormResponseCreateRequest> = z.object({
  clientId: z.string(),
  companyId: z.string().optional(),
  formId: z.string(),
});
