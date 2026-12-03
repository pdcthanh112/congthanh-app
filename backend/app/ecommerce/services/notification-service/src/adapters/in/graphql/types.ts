import { Field, ID, InputType, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import type { BroadcastAudience, BroadcastStatus } from '../../../domain/broadcast.js';
import type { Category, Channel } from '../../../domain/notification.js';

/** Giá trị lấy đúng từ Channel của domain: thêm/bớt giá trị ở domain mà quên sửa ở đây thì tsc báo lỗi. */
export const ChannelGql = { IN_APP: 'IN_APP', EMAIL: 'EMAIL', SMS: 'SMS', WEB_PUSH: 'WEB_PUSH', FCM: 'FCM' } as const satisfies { [K in Channel]: K };
export type ChannelGql = Channel;
/** Giá trị lấy đúng từ Category của domain: thêm/bớt giá trị ở domain mà quên sửa ở đây thì tsc báo lỗi. */
export const CategoryGql = { ORDER: 'ORDER', PAYMENT: 'PAYMENT', REVIEW: 'REVIEW', WISHLIST: 'WISHLIST', PROMOTION: 'PROMOTION', MESSAGE: 'MESSAGE', SYSTEM: 'SYSTEM', INVENTORY: 'INVENTORY' } as const satisfies { [K in Category]: K };
export type CategoryGql = Category;
registerEnumType(ChannelGql, { name: 'NotificationChannel' });
registerEnumType(CategoryGql, { name: 'NotificationCategory' });

@ObjectType('Notification')
export class NotificationModel {
  @Field(() => ID) id!: string;
  @Field(() => CategoryGql) category!: CategoryGql;
  @Field() type!: string;
  @Field() title!: string;
  @Field() body!: string;
  @Field(() => String, { nullable: true }) link!: string | null;
  @Field(() => Date, { nullable: true }) readAt!: Date | null;
  @Field() createdAt!: Date;
}

@ObjectType('NotificationPage')
export class NotificationPageModel {
  @Field(() => [NotificationModel]) items!: NotificationModel[];
  @Field(() => Int) total!: number;
}

@ObjectType('QuietHours')
export class QuietHoursModel {
  @Field() start!: string;
  @Field() end!: string;
  @Field() timezone!: string;
}

@ObjectType('NotificationSetting')
export class SettingModel {
  @Field(() => CategoryGql) category!: CategoryGql;
  @Field(() => ChannelGql) channel!: ChannelGql;
  @Field() enabled!: boolean;
  @Field({ description: 'false với nhóm giao dịch (đơn hàng, thanh toán) qua in-app/email' }) editable!: boolean;
}

@ObjectType('NotificationPreferences')
export class PreferencesModel {
  @Field(() => [SettingModel]) settings!: SettingModel[];
  @Field(() => QuietHoursModel, { nullable: true }) quietHours!: QuietHoursModel | null;
}

@InputType()
export class SettingInput {
  @Field(() => CategoryGql) category!: CategoryGql;
  @Field(() => ChannelGql) channel!: ChannelGql;
  @Field() enabled!: boolean;
}

@InputType()
export class QuietHoursInput {
  @Field({ description: 'HH:mm' }) start!: string;
  @Field({ description: 'HH:mm, có thể qua ngày' }) end!: string;
  @Field({ defaultValue: 'America/New_York' }) timezone!: string;
}

@InputType()
export class WebPushInput {
  @Field() endpoint!: string;
  @Field() p256dh!: string;
  @Field() auth!: string;
}

@InputType()
export class SendNotificationInput {
  @Field(() => ID) userId!: string;
  @Field() title!: string;
  @Field() body!: string;
  @Field(() => String, { nullable: true }) link?: string | null;
  @Field(() => [ChannelGql], { defaultValue: [ChannelGql.IN_APP] }) channels!: ChannelGql[];
}

// ---------- gửi hàng loạt (ADR 0034) ----------

/** Giá trị lấy đúng từ BroadcastStatus của domain: thêm/bớt giá trị ở domain mà quên sửa ở đây thì tsc báo lỗi. */
export const BroadcastStatusGql = { SCHEDULED: 'SCHEDULED', EXPANDING: 'EXPANDING', SENDING: 'SENDING', COMPLETED: 'COMPLETED', CANCELLED: 'CANCELLED' } as const satisfies { [K in BroadcastStatus]: K };
export type BroadcastStatusGql = BroadcastStatus;
/** Giá trị lấy đúng từ BroadcastAudience['kind'] của domain: thêm/bớt giá trị ở domain mà quên sửa ở đây thì tsc báo lỗi. */
export const BroadcastAudienceKindGql = { ALL_USERS: 'ALL_USERS', ROLE: 'ROLE' } as const satisfies { [K in BroadcastAudience['kind']]: K };
export type BroadcastAudienceKindGql = BroadcastAudience['kind'];
registerEnumType(BroadcastStatusGql, { name: 'BroadcastStatus' });
registerEnumType(BroadcastAudienceKindGql, { name: 'BroadcastAudienceKind' });

@InputType()
export class BroadcastAudienceInput {
  @Field(() => BroadcastAudienceKindGql) kind!: BroadcastAudienceKindGql;
  @Field(() => String, { nullable: true, description: 'Realm role khi kind = ROLE' }) role?: string | null;
}

@InputType()
export class CreateBroadcastInput {
  @Field(() => CategoryGql, { defaultValue: CategoryGql.PROMOTION, description: 'PROMOTION hoặc SYSTEM' })
  category!: CategoryGql;
  @Field() title!: string;
  @Field() body!: string;
  @Field(() => String, { nullable: true, description: 'Đường dẫn trong app, bắt đầu bằng /' }) link?: string | null;
  @Field(() => [ChannelGql]) channels!: ChannelGql[];
  @Field(() => BroadcastAudienceInput, { nullable: true, description: 'Bỏ trống = mọi người dùng' })
  audience?: BroadcastAudienceInput | null;
  @Field(() => Date, { nullable: true, description: 'Hẹn giờ gửi (UTC); bỏ trống = gửi ngay' })
  scheduledAt?: Date | null;
}

@ObjectType('BroadcastChannelProgress')
export class BroadcastChannelProgressModel {
  @Field(() => ChannelGql) channel!: ChannelGql;
  @Field(() => Int) pending!: number;
  @Field(() => Int) sent!: number;
  @Field(() => Int) failed!: number;
  @Field(() => Int) skipped!: number;
}

@ObjectType('Broadcast')
export class BroadcastModel {
  @Field(() => ID) id!: string;
  @Field(() => CategoryGql) category!: CategoryGql;
  @Field() title!: string;
  @Field() body!: string;
  @Field(() => String, { nullable: true }) link!: string | null;
  @Field(() => [ChannelGql]) channels!: ChannelGql[];
  @Field(() => BroadcastAudienceKindGql) audienceKind!: BroadcastAudienceKindGql;
  @Field(() => String, { nullable: true }) audienceRole!: string | null;
  @Field(() => BroadcastStatusGql) status!: BroadcastStatusGql;
  @Field() scheduledAt!: Date;
  @Field(() => Int, { description: 'Số người dùng đã duyệt qua trong danh sách người nhận' }) audienceScanned!: number;
  @Field(() => Int, { description: 'Số thông báo đã tạo (đã trừ người tắt nhóm này)' }) recipients!: number;
  @Field() createdBy!: string;
  @Field() createdAt!: Date;
  @Field(() => Date, { nullable: true }) completedAt!: Date | null;
  @Field(() => Date, { nullable: true }) cancelledAt!: Date | null;
}

@ObjectType('BroadcastPage')
export class BroadcastPageModel {
  @Field(() => [BroadcastModel]) items!: BroadcastModel[];
  @Field(() => Int) total!: number;
}
