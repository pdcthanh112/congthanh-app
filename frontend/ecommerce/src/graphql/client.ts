import type { TypedDocument } from './documents';

export const GATEWAY_URL = process.env.GATEWAY_URL ?? process.env.NEXT_PUBLIC_GATEWAY_URL ?? 'http://localhost:9080';
export const GRAPHQL_URL = process.env.GRAPHQL_URL ?? process.env.NEXT_PUBLIC_GRAPHQL_URL ?? `${GATEWAY_URL}/graphql`;

export const BROWSER_GRAPHQL_PATH = '/api/graphql';

export type GraphQLErrorCode = 'UNAUTHENTICATED' | 'FORBIDDEN' | 'NOT_FOUND' | 'BAD_USER_INPUT' | 'UNAVAILABLE' | string;

export class GraphQLRequestError extends Error {
  constructor(
    message: string,
    readonly code: GraphQLErrorCode | undefined,
    readonly status: number,
    readonly errors: {
      message: string;
      extensions?: { code?: string; reason?: string };
    }[] = []
  ) {
    super(message);
    this.name = 'GraphQLRequestError';
  }
}

const isBrowser = () => typeof window !== 'undefined';

type TokenProvider = () => Promise<string | undefined>;
const PROVIDER_KEY = Symbol.for('congthanh.serverTokenProvider');
type WithProvider = typeof globalThis & { [PROVIDER_KEY]?: TokenProvider };

export function registerServerTokenProvider(provider: TokenProvider) {
  (globalThis as WithProvider)[PROVIDER_KEY] = provider;
}

export async function serverToken(): Promise<string | undefined> {
  if (isBrowser()) return undefined;
  return (globalThis as WithProvider)[PROVIDER_KEY]?.();
}

export type GqlOptions = {
  revalidate?: number;
  anonymous?: boolean;
};

type Body<T> = {
  data?: T;
  errors?: {
    message: string;
    extensions?: {
      code?: string;
      reason?: string;
    };
  }[];
};

async function send<TResult>(query: string, variables: unknown, opts: GqlOptions): Promise<[Response, Body<TResult>]> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/graphql-response+json, application/json',
  };
  let url = BROWSER_GRAPHQL_PATH;
  let cache: RequestInit = { cache: 'no-store' };
  if (!isBrowser()) {
    url = GRAPHQL_URL;
    const token = opts.anonymous ? undefined : await serverToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    if (opts.revalidate !== undefined && !token) cache = { next: { revalidate: opts.revalidate } } as RequestInit;
  }
  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query, variables: variables ?? {} }),
    credentials: 'same-origin',
    ...cache,
  });
  const body = (await res.json().catch(() => ({}))) as Body<TResult>;
  return [res, body];
}

const unauthenticated = (res: Response, body: Body<unknown>) => res.status === 401 || body.errors?.some((e) => e.extensions?.code === 'UNAUTHENTICATED');

async function request<TResult>(query: string, variables: unknown, opts: GqlOptions): Promise<TResult> {
  let [res, body] = await send<TResult>(query, variables, opts);
  if (isBrowser() && unauthenticated(res, body)) {
    const { getSession } = await import('next-auth/react');
    const session = await getSession();
    if (session && !session.error) [res, body] = await send<TResult>(query, variables, opts);
  }

  if (body.errors?.length || !body.data) {
    const first = body.errors?.[0];
    throw new GraphQLRequestError(
      first?.message ?? `GraphQL HTTP ${res.status}`,
      first?.extensions?.code ?? (res.status === 401 ? 'UNAUTHENTICATED' : undefined),
      res.status,
      body.errors
    );
  }
  return body.data;
}

type VarsArg<TVariables> = TVariables extends Record<string, never> ? [] : [TVariables];

export async function gql<TResult, TVariables>(document: TypedDocument<TResult, TVariables>, ...[variables]: VarsArg<TVariables>): Promise<TResult> {
  return request<TResult>(document, variables, {});
}

export async function gqlWith<TResult, TVariables>(opts: GqlOptions, document: TypedDocument<TResult, TVariables>, ...[variables]: VarsArg<TVariables>): Promise<TResult> {
  return request<TResult>(document, variables, opts);
}

export const isUnauthenticated = (e: unknown) => e instanceof GraphQLRequestError && e.code === 'UNAUTHENTICATED';
