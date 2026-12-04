import { DomainError, resiliencePolicy } from '@ecommerce/platform';
import { Logger } from '@nestjs/common';
import { z } from 'zod';
import type { CustomerAccount, CustomerDirectory } from '../../application/ports.js';

export interface KeycloakAdminOptions {
  /** http://keycloak:8080 */
  baseUrl: string;
  realm: string;
  /** Client confidential có service account với role realm-management/view-users, query-users. */
  clientId: string;
  /** Rỗng = chưa cấu hình: mọi lời gọi báo UNAVAILABLE (fail-closed), không thử đăng nhập. */
  clientSecret: string;
}

/** Làm mới token trước khi hết hạn chừng này. */
const TOKEN_REFRESH_MARGIN_MS = 10_000;

const kcUser = z.object({
  id: z.string(),
  username: z.string(),
  email: z.string().optional(),
  emailVerified: z.boolean().optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  enabled: z.boolean(),
  createdTimestamp: z.number().optional(),
});
const kcUsers = z.array(kcUser);
const kcToken = z.object({ access_token: z.string(), expires_in: z.number() });

/** Tìm khách qua Keycloak Admin REST API (client credentials). */
export class KeycloakCustomerDirectory implements CustomerDirectory {
  private readonly log = new Logger(KeycloakCustomerDirectory.name);
  private token?: { value: string; expiresAt: number };
  private readonly policy = resiliencePolicy({ timeoutMs: 3_000 });

  constructor(private readonly opts: KeycloakAdminOptions) {}

  async search(query: string, first: number, max: number): Promise<{ items: CustomerAccount[]; total: number }> {
    if (!this.opts.clientSecret) throw DomainError.unavailable('customer directory is not configured');
    const search = encodeURIComponent(query);
    const [users, count] = await Promise.all([this.call(`/users?search=${search}&first=${first}&max=${max}&briefRepresentation=true`), this.call(`/users/count?search=${search}`)]);
    return { items: kcUsers.parse(users).map(toAccount), total: z.number().parse(count) };
  }

  private async call(path: string): Promise<unknown> {
    return this.policy.execute(async ({ signal }) => {
      const res = await fetch(`${this.opts.baseUrl}/admin/realms/${this.opts.realm}${path}`, {
        headers: { authorization: `Bearer ${await this.accessToken()}` },
        signal,
      });
      if (res.status === 401) this.token = undefined;
      if (!res.ok) throw DomainError.unavailable(`keycloak admin ${res.status}`);
      return res.json();
    });
  }

  private async accessToken(): Promise<string> {
    if (this.token && this.token.expiresAt > Date.now() + TOKEN_REFRESH_MARGIN_MS) return this.token.value;
    const res = await fetch(`${this.opts.baseUrl}/realms/${this.opts.realm}/protocol/openid-connect/token`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: this.opts.clientId,
        client_secret: this.opts.clientSecret,
      }),
    });
    if (!res.ok) {
      this.log.error(`keycloak token request failed: ${res.status}`);
      throw DomainError.unavailable('cannot authenticate to keycloak');
    }
    const body = kcToken.parse(await res.json());
    this.token = { value: body.access_token, expiresAt: Date.now() + body.expires_in * 1000 };
    return this.token.value;
  }
}

function toAccount(u: z.infer<typeof kcUser>): CustomerAccount {
  return {
    id: u.id,
    username: u.username,
    email: u.email ?? null,
    firstName: u.firstName ?? null,
    lastName: u.lastName ?? null,
    enabled: u.enabled,
    emailVerified: u.emailVerified ?? false,
    createdAt: u.createdTimestamp ? new Date(u.createdTimestamp) : null,
  };
}
