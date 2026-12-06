import { Directive, Field, GraphQLISODateTime, ID, InputType, Int, ObjectType, registerEnumType } from "@nestjs/graphql";
import type { CategoryStatus } from "../../../domain/category.js";
import type { TagStatus } from "../../../domain/tag.js";

/** Giá trị lấy đúng từ CategoryStatus của domain: thêm/bớt giá trị ở domain mà quên sửa ở đây thì tsc báo lỗi. */
export const CategoryStatusGql = { ACTIVE: "ACTIVE", INACTIVE: "INACTIVE" } as const satisfies { [K in CategoryStatus]: K };
export type CategoryStatusGql = CategoryStatus;
registerEnumType(CategoryStatusGql, { name: "CategoryStatus" });

/** Giá trị lấy đúng từ TagStatus của domain: thêm/bớt giá trị ở domain mà quên sửa ở đây thì tsc báo lỗi. */
export const TagStatusGql = { ACTIVE: "ACTIVE", INACTIVE: "INACTIVE" } as const satisfies { [K in TagStatus]: K };
export type TagStatusGql = TagStatus;
registerEnumType(TagStatusGql, { name: "TagStatus" });

@ObjectType("Category", { description: "Danh mục sản phẩm (cây tối đa 5 cấp)" })
@Directive('@key(fields: "id")')
export class CategoryModel {
  @Field(() => ID) id!: string;
  @Field() name!: string;
  @Field() slug!: string;
  @Field(() => String, { nullable: true }) description!: string | null;
  @Field(() => String, { nullable: true }) image!: string | null;
  @Field(() => ID, { nullable: true }) parentId!: string | null;
  @Field(() => CategoryStatusGql) status!: CategoryStatusGql;
  @Field(() => Int) sortOrder!: number;
  @Field(() => Int, { description: "Gửi kèm khi sửa để chống ghi đè (optimistic locking)" }) version!: number;
  @Field(() => GraphQLISODateTime) createdAt!: Date;
  @Field(() => GraphQLISODateTime) updatedAt!: Date;
}

@ObjectType("Brand")
@Directive('@key(fields: "id")')
export class BrandModel {
  @Field(() => Int) id!: number;
  @Field() name!: string;
  @Field() slug!: string;
  @Field(() => String, { nullable: true }) image!: string | null;
  @Field() active!: boolean;
}

@ObjectType("Tag")
@Directive('@key(fields: "id")')
export class TagModel {
  @Field(() => Int) id!: number;
  @Field() name!: string;
  @Field(() => TagStatusGql) status!: TagStatusGql;
}

@ObjectType("TagPage")
export class TagPageModel {
  @Field(() => [TagModel]) items!: TagModel[];
  @Field(() => Int) total!: number;
  @Field(() => Int) page!: number;
  @Field(() => Int) size!: number;
}

@ObjectType("Country")
@Directive("@shareable")
export class CountryModel {
  @Field(() => Int) id!: number;
  @Field({ description: "ISO 3166-1 alpha-2" }) isoCode!: string;
  @Field(() => String, { nullable: true }) isoCode3!: string | null;
  @Field() name!: string;
  @Field(() => String, { nullable: true }) nameOrigin!: string | null;
  @Field(() => String, { nullable: true }) phoneCode!: string | null;
  @Field(() => String, { nullable: true }) currencyCode!: string | null;
  @Field(() => String, { nullable: true }) currencySymbol!: string | null;
  @Field(() => String, { nullable: true }) locale!: string | null;
  @Field(() => String, { nullable: true }) timezone!: string | null;
}

@ObjectType("Product")
@Directive('@key(fields: "id")')
export class ProductRef {
  @Field(() => ID) id!: string;
}

@InputType()
export class CreateCategoryInput {
  @Field() name!: string;
  @Field(() => String, { nullable: true }) slug?: string | null;
  @Field(() => String, { nullable: true }) description?: string | null;
  @Field(() => String, { nullable: true }) image?: string | null;
  @Field(() => ID, { nullable: true }) parentId?: string | null;
  @Field(() => Int, { nullable: true }) sortOrder?: number;
}

@InputType()
export class UpdateCategoryInput {
  @Field(() => ID) id!: string;
  @Field(() => Int) version!: number;
  @Field() name!: string;
  @Field(() => String, { nullable: true }) slug?: string | null;
  @Field(() => String, { nullable: true }) description?: string | null;
  @Field(() => String, { nullable: true }) image?: string | null;
  @Field(() => Int, { nullable: true }) sortOrder?: number;
}

@InputType()
export class MoveCategoryInput {
  @Field(() => ID) id!: string;
  @Field(() => Int) version!: number;
  @Field(() => ID, { nullable: true, description: "null = chuyển lên gốc" }) parentId?: string | null;
}

@ObjectType("Banner", { description: "Banner trang chủ storefront (ADR 0039)" })
export class BannerModel {
  @Field(() => ID) id!: string;
  @Field({ description: "Tiêu đề, dùng làm alt text của ảnh" }) title!: string;
  @Field() imageUrl!: string;
  @Field(() => String, { nullable: true, description: "Đường dẫn trong app (/...) hoặc URL https; null = không bấm được" })
  linkUrl!: string | null;
  @Field(() => Int) sortOrder!: number;
  @Field() active!: boolean;
  @Field(() => GraphQLISODateTime, { nullable: true }) startsAt!: Date | null;
  @Field(() => GraphQLISODateTime, { nullable: true }) endsAt!: Date | null;
  @Field(() => Int, { description: "Gửi kèm khi sửa để chống ghi đè (optimistic locking)" }) version!: number;
  @Field(() => GraphQLISODateTime) updatedAt!: Date;
}

@InputType()
export class BannerInput {
  @Field() title!: string;
  @Field() imageUrl!: string;
  @Field(() => String, { nullable: true }) linkUrl?: string | null;
  @Field(() => Int, { nullable: true }) sortOrder?: number | null;
  @Field(() => Boolean, { nullable: true }) active?: boolean | null;
  @Field(() => GraphQLISODateTime, { nullable: true }) startsAt?: Date | null;
  @Field(() => GraphQLISODateTime, { nullable: true }) endsAt?: Date | null;
}

@InputType()
export class BrandInput {
  @Field() name!: string;
  @Field(() => String, { nullable: true }) slug?: string | null;
  @Field(() => String, { nullable: true }) image?: string | null;
  @Field(() => Boolean, { nullable: true }) active?: boolean;
}
