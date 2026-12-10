export type ID = string;
export type DateTime = string;

export type Money = {
  amount: number;
  currency: string;
  formatted: string;
};

export type StockStatus = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK' | 'BACKORDER' | 'DISCONTINUED';

export type RatingSummary = {
  average: number;
  count: number;
  stars: number[];
};

export type CategoryRef = {
  id: ID;
  name: string;
  slug: string;
};

export type Category = CategoryRef & {
  description: string | null;
  image: string | null;
  parentId: ID | null;
  sortOrder: number;
  children: (CategoryRef & { image: string | null })[];
};

export type ProductCard = {
  id: ID;
  name: string;
  slug: string | null;
  thumbnail: string | null;
  price: Money;
  originalPrice: Money;
  discountPercent: number;
  ratingSummary: Pick<RatingSummary, 'average' | 'count'>;
  inWishlist: boolean;
};

export type Stock = {
  available: number;
  status: StockStatus;
};

export type ProductAttribute = {
  group: string | null;
  name: string;
  value: string;
};

export type ProductSpecificationGroup = {
  name: string | null;
  items: { name: string; value: string }[];
};

export type ProductOption = {
  id: ID;
  name: string;
  values: string[];
};

export type ProductVariant = {
  id: ID;
  name: string;
  slug: string | null;
  sku: string | null;
  price: Money | null;
  thumbnail: string | null;
  images: string[];
  options: { optionId: ID; name: string; value: string }[];
  stock: Stock | null;
};

export type Product = ProductCard & {
  sku: string;
  description: string | null;
  images: string[];
  brandName: string | null;
  sellerId: ID;
  active: boolean;
  stock: Stock | null;
  categories: CategoryRef[];
  tags: { id: number; name: string }[];
  ratingSummary: RatingSummary;
};

export type ProductDetail = Product & {
  parentId: ID | null;
  hasVariant: boolean;
  attributes: ProductAttribute[];
  specifications: ProductSpecificationGroup[];
  options: ProductOption[];
  variants: ProductVariant[];
};

export type RecommendationKind = 'BOUGHT_TOGETHER' | 'SIMILAR';

export type Recommendation = {
  score: number;
  reason: string;
  product: ProductCard;
};

export type ProductPage = {
  items: ProductCard[];
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
};

export type CartLine = {
  id: ID;
  quantity: number;
  purchasable: boolean;
  issue: string | null;
  unitPrice: Money | null;
  lineTotal: Money | null;
  product: Pick<ProductCard, 'id' | 'name' | 'slug' | 'thumbnail'> | null;
};

export type Cart = {
  id: ID | null;
  itemCount: number;
  checkoutReady: boolean;
  subtotal: Money;
  lines: CartLine[];
};

export type AddressLabel = 'HOME' | 'OFFICE' | 'OTHER';

export type ShippingAddress = {
  id: ID;
  label: AddressLabel;
  fullName: string;
  phoneNumber: string;
  addressLine: string;
  provinceCode: string | null;
  districtCode: string | null;
  wardCode: string | null;
  postalCode: string | null;
  countryCode: string;
  isDefault: boolean;
};

export type AddressInput = {
  label?: AddressLabel;
  fullName: string;
  phoneNumber: string;
  addressLine: string;
  provinceCode?: string | null;
  districtCode?: string | null;
  wardCode?: string | null;
  postalCode?: string | null;
  countryCode?: string;
};

export type WishlistPage = {
  total: number;
  items: {
    addedAt: DateTime;
    product: ProductCard;
  }[];
};

export type ReviewSort = 'HELPFUL' | 'NEWEST' | 'RATING_HIGH' | 'RATING_LOW';

export type Review = {
  id: ID;
  rating: number;
  title: string | null;
  content: string | null;
  mediaUrls: string[];
  authorName: string;
  verifiedPurchase: boolean;
  helpfulCount: number;
  sellerReply: string | null;
  createdAt: DateTime;
};

export type ReviewPage = {
  total: number;
  items: Review[];
};

export type AnswerRole = 'CUSTOMER' | 'SELLER' | 'STAFF';

export type ProductAnswer = {
  id: ID;
  content: string;
  authorName: string;
  role: AnswerRole;
  verifiedBuyer: boolean;
  createdAt: string;
};

export type ProductQuestion = {
  id: ID;
  content: string;
  authorName: string;
  answerCount: number;
  answers: ProductAnswer[];
  createdAt: string;
};

export type ProductQuestionPage = {
  total: number;
  items: ProductQuestion[];
};

export type NotificationCategory = 'INVENTORY' | 'MESSAGE' | 'ORDER' | 'PAYMENT' | 'PROMOTION' | 'REVIEW' | 'SYSTEM' | 'WISHLIST';

export type Notification = {
  id: ID;
  type: string;
  category: NotificationCategory;
  title: string;
  body: string;
  link: string | null;
  readAt: DateTime | null;
  createdAt: DateTime;
};
export type NotificationPage = {
  total: number;
  items: Notification[];
};

export type OrderSummary = {
  orderCode: string;
  status: string;
  itemCount: number;
  total: Money;
  placedAt: DateTime;
};

export type Order = {
  orderId: ID;
  orderCode: string;
  status: string;
  placedAt: DateTime;
  paymentMethod: string | null;
  promotionCode: string | null;
  note: string | null;
  cancelReason: string | null;
  subtotal: Money;
  discount: Money;
  total: Money;
  shippingAddress: {
    fullName: string;
    phone: string;
    line1: string;
    line2: string | null;
    ward: string | null;
    district: string | null;
    city: string;
    country: string;
    postalCode: string | null;
  } | null;
  lines: {
    name: string;
    sku: string | null;
    quantity: number;
    unitPrice: Money;
    total: Money;
    product: Pick<ProductCard, 'id' | 'slug' | 'thumbnail'> | null;
  }[];
};

export type PaymentMethod = 'CARD' | 'APPLE_PAY' | 'GOOGLE_PAY' | 'PAYPAL' | 'AFFIRM' | 'KLARNA' | 'AFTERPAY';

export type CheckoutInput = {
  idempotencyKey: string;
  paymentMethod: PaymentMethod;
  shippingAddressId?: ID | null;
  promotionCode?: string | null;
  note?: string | null;
  returnUrl?: string | null;
  paymentToken?: string | null;
  expectedTotal?: number | null;
};

export type OpenCheckoutInput = {
  idempotencyKey: string;
  shippingAddressId?: ID | null;
  promotionCode?: string | null;
  note?: string | null;
};

export type UpdateCheckoutInput = {
  shippingAddressId?: ID | null;
  promotionCode?: string | null;
  removePromotion?: boolean | null;
  carrier?: string | null;
  serviceCode?: string | null;
  note?: string | null;
};

export type PlaceCheckoutInput = {
  idempotencyKey: string;
  paymentMethod: PaymentMethod;
  paymentToken?: string | null;
  returnUrl?: string | null;
  expectedTotal?: number | null;
  storeCredit?: number | null;
  loyaltyPoints?: number | null;
  deviceId?: string | null;
};

export type CheckoutShippingOption = {
  carrier: string;
  serviceCode: string;
  serviceName: string | null;
  fee: Money;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  selected: boolean;
};

export type CheckoutResult = {
  checkoutSessionId: ID;
  status: string;
  orderId: ID | null;
  orderCode: string | null;
  subtotal: Money;
  discount: Money;
  shippingFee: Money;
  tax: Money;
  total: Money;
  failureReason: string | null;
  checkoutUrl: string | null;
  shippingOptions: CheckoutShippingOption[];
  promotionCode: string | null;
  promotionError: string | null;
  expiresAt: DateTime | null;
};

export type CheckoutProgress = {
  orderCode: string;
  orderStatus: string;
  step: string | null;
  failureReason: string | null;
  paymentRedirectUrl: string | null;
};

export type PromotionQuote = {
  valid: boolean;
  reason: string | null;
  subtotal: Money;
  discount: Money | null;
  total: Money;
};

export type SearchEntry = {
  keyword: string;
  searchedAt: DateTime;
};

export type ProductSort = 'RELEVANCE' | 'NEWEST' | 'PRICE_ASC' | 'PRICE_DESC' | 'DISCOUNT';

export type FacetBucket = {
  value: string;
  count: number;
};

export type FacetFilterInput = { key: string; values: string[] };

export type FacetGroup = { key: string; values: FacetBucket[] };

export type ProductSearchInput = {
  attributes?: FacetFilterInput[] | null;
  options?: FacetFilterInput[] | null;
  text?: string | null;
  categoryId?: ID | null;
  brandIds?: ID[] | null;
  currency?: string | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  sort?: ProductSort | null;
  onSale?: boolean | null;
  page?: number;
  limit?: number;
};

export type ProductSearchResult = {
  items: ProductCard[];
  page: number;
  limit: number;
  total: number;
  brands: FacetBucket[];
  categories: FacetBucket[];
  attributes: FacetGroup[];
  options: FacetGroup[];
};

export type Brand = {
  id: number;
  name: string;
  slug: string;
  image: string | null;
};

export type Banner = {
  id: ID;
  title: string;
  imageUrl: string;
  linkUrl: string | null;
};

export type ProductRef = Pick<ProductCard, 'id' | 'name' | 'slug' | 'thumbnail'>;

export type ReviewStatus = 'PUBLISHED' | 'HIDDEN';

export type MyReview = Review & {
  version: number;
  status: ReviewStatus;
  moderationReason: string | null;
  product: ProductRef;
};

export type PendingReview = {
  orderId: ID;
  purchasedAt: DateTime | null;
  product: ProductRef;
};

export type EditReviewInput = {
  rating: number;
  title?: string | null;
  content?: string | null;
  mediaUrls?: string[];
};

export type SubmitReviewInput = EditReviewInput & { orderId: ID; productId: ID };

export type NotificationChannel = 'EMAIL' | 'FCM' | 'IN_APP' | 'SMS' | 'WEB_PUSH';

export type NotificationSetting = {
  category: NotificationCategory;
  channel: NotificationChannel;
  enabled: boolean;
  editable: boolean;
};

export type QuietHours = {
  start: string;
  end: string;
  timezone: string;
};

export type NotificationPreferences = {
  settings: NotificationSetting[];
  quietHours: QuietHours | null;
};

export type SettingInput = Pick<NotificationSetting, 'category' | 'channel' | 'enabled'>;

export type WebPushInput = {
  endpoint: string;
  p256dh: string;
  auth: string;
};

export type ConversationKind = 'SELLER' | 'SUPPORT';

export type Conversation = {
  id: ID;
  kind: ConversationKind;
  customerId: ID;
  counterpartId: ID;
  orderId: ID | null;
  lastMessageAt: DateTime | null;
  lastMessagePreview: string | null;
  lastSeq: number;
  unread: number;
  product: ProductRef | null;
};

export type ConversationPage = {
  total: number;
  items: Conversation[];
};

export type ChatMessage = {
  id: ID;
  conversationId: ID;
  senderId: ID;
  body: string;
  attachments: string[];
  createdAt: DateTime;
  seq: number;
  clientMessageId: string | null;
};

export type MessageInput = {
  body: string;
  attachments?: string[];
  clientMessageId?: string | null;
};

export type StartConversationResult = {
  conversation: Conversation;
  message: ChatMessage;
};
