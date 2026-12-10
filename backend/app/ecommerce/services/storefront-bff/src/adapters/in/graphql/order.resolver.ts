import { CurrentPrincipal, type Principal } from '@ecommerce/platform';
import { Args, Context, ID, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { StorefrontService } from '../../../application/storefront.service.js';
import { clientIp, type GqlCtx } from './loaders.js';
import { checkoutResult, order, orderSummary } from './mappers.js';
import { CheckoutInput, CheckoutProgressModel, CheckoutResultModel, OpenCheckoutInput, OrderModel, OrderSummaryModel, PlaceCheckoutInput, UpdateCheckoutInput } from './types.js';

@Resolver(() => OrderModel)
export class OrderResolver {
  constructor(private readonly svc: StorefrontService) {}

  @Mutation(() => CheckoutResultModel, {
    description: 'Đặt hàng từ giỏ mặc định: báo giá lại, kiểm tra gian lận, tạo đơn (hoặc giữ lại chờ duyệt)',
  })
  async checkout(@CurrentPrincipal() p: Principal, @Context() ctx: GqlCtx, @Args('input') input: CheckoutInput) {
    const ip = clientIp(ctx);
    return checkoutResult(await this.svc.checkout(p, { ...input, ...(ip ? { clientIp: ip } : {}) }));
  }

  @Mutation(() => CheckoutResultModel, {
    description: 'Mở phiên checkout từ giỏ mặc định: báo giá phí ship, thuế, giảm giá và các lựa chọn vận chuyển',
  })
  async openCheckout(@CurrentPrincipal() p: Principal, @Args('input') input: OpenCheckoutInput) {
    return checkoutResult(await this.svc.openCheckout(p, input));
  }

  @Mutation(() => CheckoutResultModel, { description: 'Đổi địa chỉ, mã giảm giá, hãng vận chuyển hoặc ghi chú rồi báo giá lại' })
  async updateCheckout(@CurrentPrincipal() p: Principal, @Args('id', { type: () => ID }) id: string, @Args('input') input: UpdateCheckoutInput) {
    return checkoutResult(await this.svc.updateCheckout(p, id, input));
  }

  @Mutation(() => CheckoutResultModel, { description: 'Đặt đơn cho phiên đã mở (có thể trừ store credit, điểm thưởng)' })
  async placeCheckout(@CurrentPrincipal() p: Principal, @Context() ctx: GqlCtx, @Args('id', { type: () => ID }) id: string, @Args('input') input: PlaceCheckoutInput) {
    const ip = clientIp(ctx);
    return checkoutResult(await this.svc.placeCheckout(p, id, { ...input, ...(ip ? { clientIp: ip } : {}) }));
  }

  @Query(() => CheckoutResultModel, { description: 'Trạng thái phiên checkout (poll khi đơn đang chờ duyệt)' })
  async checkoutSession(@CurrentPrincipal() p: Principal, @Args('id', { type: () => ID }) id: string) {
    return checkoutResult(await this.svc.checkoutSession(p, id));
  }

  @Query(() => CheckoutProgressModel, { description: 'Tiến trình saga đặt hàng (poll mỗi 1-2 giây)' })
  async checkoutProgress(@CurrentPrincipal() p: Principal, @Args('orderCode') orderCode: string) {
    const r = await this.svc.orders.progress(p.token, orderCode);
    return {
      ...r,
      step: r.step ?? null,
      paymentRedirectUrl: r.paymentRedirectUrl ?? null,
      failureReason: r.failureReason ?? null,
    };
  }

  @Query(() => [OrderSummaryModel])
  async myOrders(@CurrentPrincipal() p: Principal, @Args('limit', { type: () => Int, defaultValue: 20 }) limit: number) {
    return (await this.svc.orders.history(p.token, Math.min(Math.max(limit, 1), 100))).map(orderSummary);
  }

  @Query(() => OrderModel)
  async order(@CurrentPrincipal() p: Principal, @Args('orderCode') orderCode: string) {
    return order(await this.svc.orders.get(p.token, orderCode));
  }

  @Mutation(() => OrderModel, { description: 'Huỷ đơn khi chưa giao cho vận chuyển' })
  async cancelOrder(@CurrentPrincipal() p: Principal, @Args('orderCode') orderCode: string, @Args('reason', { nullable: true }) reason?: string) {
    await this.svc.orders.cancel(p.token, orderCode, reason?.slice(0, 500));
    return order(await this.svc.orders.get(p.token, orderCode));
  }
}
