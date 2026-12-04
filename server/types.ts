// The request/response shape every function in server/ uses. server/adapter.ts turns a Vercel request into an
// ApiEvent and writes an ApiResult back as the HTTP response.

export interface ApiEvent {
  httpMethod: string;
  path: string;
  rawUrl: string;
  rawQuery: string;
  /** Header names are lower-cased. */
  headers: Record<string, string | undefined>;
  queryStringParameters: Record<string, string | undefined> | null;
  /** Raw request body as text (the Razorpay webhook signature is checked against these exact bytes). */
  body: string | null;
  isBase64Encoded: boolean;
}

export interface ApiResult {
  statusCode: number;
  /** Entries whose value is undefined are skipped. */
  headers?: Record<string, string | undefined>;
  body?: string;
  isBase64Encoded?: boolean;
}

export type Handler = (event: ApiEvent) => Promise<ApiResult>;
