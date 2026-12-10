import { paginate } from "src/lib/pagination";
import type { ListArgs } from "src/lib/pagination";
import { buildSearchParams } from "src/transport/build-search-params";
import type { Transport } from "src/transport/http";
import { parseResponse } from "src/transport/parse-response";

import { FormResponseItemResponseSchema, FormResponsesResponseSchema } from "./schema";
import type { FormResponse, FormResponseCreateRequest, FormResponsesResponse } from "./schema";

export interface ListFormResponsesArgs extends ListArgs {
  clientId?: string;
  formId?: string;
}

export class FormResponsesResource {
  readonly #transport: Transport;
  readonly #validate: boolean;

  constructor({
    transport,
    validateResponses,
  }: {
    transport: Transport;
    validateResponses: boolean;
  }) {
    this.#transport = transport;
    this.#validate = validateResponses;
  }

  /** List form responses. */
  async list(args: ListFormResponsesArgs = {}): Promise<FormResponsesResponse> {
    const { formId, ...rest } = args;
    const path = formId ? `v1/forms/${formId}/form-responses` : "v1/forms/form-responses";
    const raw: unknown = await this.#transport.get(path, { searchParams: buildSearchParams(rest) });
    return parseResponse({
      schema: FormResponsesResponseSchema,
      data: raw,
      validate: this.#validate,
    });
  }

  /** List all form responses, following `nextToken` until exhausted. */
  async listAll(args: Omit<ListFormResponsesArgs, "nextToken"> = {}): Promise<FormResponse[]> {
    return paginate((listArgs) => this.list({ ...args, ...listArgs }), {
      limit: args.limit ?? 500,
    });
  }

  /** Request a form response (send form to a client). */
  async create(body: FormResponseCreateRequest): Promise<FormResponse> {
    const raw: unknown = await this.#transport.post("v1/form-responses", body);
    return parseResponse({
      schema: FormResponseItemResponseSchema,
      data: raw,
      validate: this.#validate,
    });
  }
}
