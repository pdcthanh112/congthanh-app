import { DomainError, Role, Roles } from "@ecommerce/platform";
import { Inject } from "@nestjs/common";
import { Args, Int, Query, Resolver } from "@nestjs/graphql";
import { CUSTOMERS, type CustomerDirectory } from "../../../application/ports.js";
import { CustomerAccountPageModel } from "./types.js";

const MIN_QUERY_LENGTH = 2;
const MAX_QUERY_LENGTH = 100;
const MAX_PAGE_SIZE = 50;

@Resolver()
export class CustomerResolver {
  constructor(@Inject(CUSTOMERS) private readonly customers: CustomerDirectory) {}

  @Query(() => CustomerAccountPageModel, { description: "Tìm tài khoản khách theo username, email hoặc tên" })
  @Roles(Role.ADMIN, Role.SUPPORT)
  async adminCustomers(
    @Args("search") search: string,
    @Args("page", { type: () => Int, defaultValue: 1 }) page: number,
    @Args("size", { type: () => Int, defaultValue: 20 }) size: number,
  ): Promise<CustomerAccountPageModel> {
    const query = search.trim();
    if (query.length < MIN_QUERY_LENGTH) throw DomainError.invalid(`search must have at least ${MIN_QUERY_LENGTH} characters`);
    if (query.length > MAX_QUERY_LENGTH) throw DomainError.invalid(`search must have at most ${MAX_QUERY_LENGTH} characters`);
    const limit = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
    const current = Math.max(page, 1);
    const { items, total } = await this.customers.search(query, (current - 1) * limit, limit);
    return { items, total, page: current, size: limit };
  }
}
