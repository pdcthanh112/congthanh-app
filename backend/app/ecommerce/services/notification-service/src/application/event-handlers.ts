import { Inject, Injectable, Logger } from '@nestjs/common';
import type { Channel, Notification } from '../domain/notification.js';
import { formatMoney, type MoneyLike, minorToMoney, templates } from '../domain/templates.js';
import { NotificationService } from './notification.service.js';
import { RECIPIENT_DIRECTORY, type RecipientDirectory, type TransactionScope, UNIT_OF_WORK, type UnitOfWork } from './ports.js';

/** Tin nhắn trong cùng khung 10 phút của một hội thoại chỉ tạo một thông báo. */
const MESSAGE_DIGEST_WINDOW_MS = 10 * 60 * 1000;

const ALL: Channel[] = ['IN_APP', 'EMAIL', 'SMS', 'WEB_PUSH', 'FCM'];
const SOFT: Channel[] = ['IN_APP', 'WEB_PUSH', 'FCM', 'EMAIL'];
const CONSUMER = 'notification-service';

const toMinor = (m: MoneyLike | undefined) => (m ? Number(m.units) * 100 + Math.round(m.nanos / 1e7) : undefined);

/**
 * Biến event miền thành thông báo. Mỗi handler chạy trong một transaction: markProcessed + bản sao cục bộ +
 * thông báo + hàng đợi gửi cùng commit, nên Kafka giao lại cũng không gửi trùng.
 */
@Injectable()
export class EventHandlers {
  private readonly log = new Logger(EventHandlers.name);

  constructor(
    @Inject(UNIT_OF_WORK) private readonly uow: UnitOfWork,
    @Inject(RECIPIENT_DIRECTORY) private readonly directory: RecipientDirectory,
    private readonly notifications: NotificationService,
  ) {}

  private async handle(eventId: string, work: (tx: TransactionScope) => Promise<(Notification | undefined)[]>) {
    const created = await this.uow.run(async (tx) => {
      if (!(await tx.markProcessed(eventId, CONSUMER))) return [];
      return work(tx);
    });
    await this.notifications.publish(created);
  }

  orderPlaced(eventId: string, orderId: string, customerId: string, total: MoneyLike | undefined) {
    return this.handle(eventId, async (tx) => {
      await tx.views.rememberOrder(orderId, customerId);
      return [
        await this.notifications.notifyIn(tx, {
          userId: customerId,
          category: 'ORDER',
          type: 'ORDER_PLACED',
          message: templates.orderPlaced(orderId, formatMoney(total)),
          dedupKey: `${eventId}:${customerId}`,
          channels: ['IN_APP', 'EMAIL', 'WEB_PUSH', 'FCM'],
        }),
      ];
    });
  }

  orderConfirmed(eventId: string, orderId: string) {
    return this.forOrder(eventId, orderId, 'ORDER', 'ORDER_CONFIRMED', templates.orderConfirmed(orderId), ALL);
  }

  orderCancelled(eventId: string, orderId: string, reason: string) {
    return this.forOrder(eventId, orderId, 'ORDER', 'ORDER_CANCELLED', templates.orderCancelled(orderId, reason), ALL);
  }

  paymentFailed(eventId: string, orderId: string, reason: string) {
    return this.forOrder(eventId, orderId, 'PAYMENT', 'PAYMENT_FAILED', templates.paymentFailed(orderId, reason), ALL);
  }

  paymentRefunded(eventId: string, orderId: string, amount: MoneyLike | undefined) {
    const m = templates.paymentRefunded(orderId, formatMoney(amount));
    return this.forOrder(eventId, orderId, 'PAYMENT', 'PAYMENT_REFUNDED', m, ['IN_APP', 'EMAIL', 'FCM']);
  }

  private forOrder(eventId: string, orderId: string, category: 'ORDER' | 'PAYMENT', type: string, message: ReturnType<typeof templates.orderConfirmed>, channels: Channel[]) {
    return this.handle(eventId, async (tx) => {
      const customerId = await tx.views.customerOfOrder(orderId);
      if (!customerId) {
        // OrderPlaced luôn tới trước (cùng partition theo order_id); thiếu nghĩa là đơn tạo trước khi service này chạy.
        this.log.warn(`no customer known for order ${orderId}; ${type} skipped`);
        return [];
      }
      return [
        await this.notifications.notifyIn(tx, {
          userId: customerId,
          category,
          type,
          message,
          dedupKey: `${eventId}:${customerId}`,
          channels,
        }),
      ];
    });
  }

  reviewReplied(eventId: string, productId: string, customerId: string) {
    return this.handle(eventId, async (tx) => [
      await this.notifications.notifyIn(tx, {
        userId: customerId,
        category: 'REVIEW',
        type: 'REVIEW_REPLIED',
        message: templates.reviewReplied(productId),
        dedupKey: `${eventId}:${customerId}`,
        channels: SOFT,
      }),
    ]);
  }

  messageSent(eventId: string, conversationId: string, recipientIds: readonly string[], preview: string, sentAt: Date) {
    const bucket = Math.floor(sentAt.getTime() / MESSAGE_DIGEST_WINDOW_MS);
    return this.handle(eventId, async (tx) =>
      Promise.all(
        recipientIds.map((userId) =>
          this.notifications.notifyIn(tx, {
            userId,
            category: 'MESSAGE',
            type: 'NEW_MESSAGE',
            message: templates.newMessage(conversationId, preview),
            dedupKey: `msg:${conversationId}:${userId}:${bucket}`,
            channels: ['IN_APP', 'WEB_PUSH', 'FCM'],
          }),
        ),
      ),
    );
  }

  wishlistAdded(eventId: string, customerId: string, productId: string) {
    return this.handle(eventId, async (tx) => {
      await tx.views.watch(customerId, productId);
      return [];
    });
  }

  wishlistRemoved(eventId: string, customerId: string, productId: string) {
    return this.handle(eventId, async (tx) => {
      await tx.views.unwatch(customerId, productId);
      return [];
    });
  }

  productUpserted(eventId: string, productId: string, name: string, price: MoneyLike | undefined) {
    return this.handle(eventId, async (tx) => {
      // Giá không kèm đơn vị tiền thì coi như không có giá: không tự gán USD.
      const currency = price?.currencyCode || undefined;
      const priceMinor = currency ? toMinor(price) : undefined;
      const before = await tx.views.updateProduct(productId, {
        name,
        ...(priceMinor !== undefined && currency ? { priceMinor, currency } : {}),
      });
      if (!before?.priceMinor || priceMinor === undefined || !currency || priceMinor >= before.priceMinor) return [];
      // Giá cũ và giá mới khác đơn vị tiền thì không so sánh được.
      if (before.currency !== currency) return [];
      // Chỉ báo khi giảm ít nhất 5% để tránh spam vì chỉnh giá lặt vặt.
      if ((before.priceMinor - priceMinor) / before.priceMinor < 0.05) return [];
      const fmt = (minor: number) => formatMoney(minorToMoney(minor, currency));
      const message = templates.priceDrop(productId, name, fmt(before.priceMinor), fmt(priceMinor));
      return this.toWatchers(tx, eventId, productId, 'PRICE_DROP', message);
    });
  }

  stockChanged(eventId: string, productId: string, available: number) {
    return this.handle(eventId, async (tx) => {
      const before = await tx.views.updateProduct(productId, { available });
      if (before?.available !== 0 || available <= 0) return [];
      // Người theo dõi qua wishlist và người bấm "báo khi có hàng" (đăng ký một lần, lấy xong thì xoá).
      const alerted = await tx.views.takeStockAlerts(productId);
      const message = templates.backInStock(productId, before.name ?? 'Sản phẩm');
      return this.toWatchers(tx, eventId, productId, 'BACK_IN_STOCK', message, alerted);
    });
  }

  lowStock(eventId: string, productId: string, available: number) {
    return this.handle(eventId, async (tx) => {
      const admins = await this.directory.withRole('ADMIN');
      return Promise.all(
        admins.map((userId) =>
          this.notifications.notifyIn(tx, {
            userId,
            category: 'INVENTORY',
            type: 'LOW_STOCK',
            message: templates.lowStock(productId, available),
            dedupKey: `${eventId}:${userId}`,
            channels: ['IN_APP', 'EMAIL'],
          }),
        ),
      );
    });
  }

  private async toWatchers(
    tx: TransactionScope,
    eventId: string,
    productId: string,
    type: string,
    message: ReturnType<typeof templates.backInStock>,
    extraRecipients: readonly string[] = [],
  ) {
    const watchers = new Set([...(await tx.views.watchers(productId)), ...extraRecipients]);
    return Promise.all(
      [...watchers].map((userId) =>
        this.notifications.notifyIn(tx, {
          userId,
          category: 'WISHLIST',
          type,
          message,
          dedupKey: `${eventId}:${userId}`,
          channels: SOFT,
        }),
      ),
    );
  }
}
