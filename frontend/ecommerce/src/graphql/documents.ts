import type * as T from './types';

export type TypedDocument<TResult, TVariables> = string & {
  readonly __result?: TResult;
  readonly __variables?: TVariables;
};
type NoVars = Record<string, never>;
const doc = <TResult, TVariables = NoVars>(source: string) => source as TypedDocument<TResult, TVariables>;

const MONEY = 'amount currency formatted';
const PRODUCT_CARD = `id name slug thumbnail price { ${MONEY} } originalPrice { ${MONEY} } discountPercent ratingSummary { average count } inWishlist`;
const CATEGORY = 'id name slug description image parentId sortOrder children { id name slug image }';
const CART = `id itemCount checkoutReady subtotal { ${MONEY} } lines { id quantity purchasable issue unitPrice { ${MONEY} } lineTotal { ${MONEY} } product { id name slug thumbnail } }`;
const ADDRESS = 'id label fullName phoneNumber addressLine provinceCode districtCode wardCode postalCode countryCode isDefault';
const REVIEW = 'id rating title content mediaUrls authorName verifiedPurchase helpfulCount sellerReply createdAt';
const NOTIFICATION = 'id type category title body link readAt createdAt';
const PRODUCT_REF = 'id name slug thumbnail';
const MY_REVIEW = `${REVIEW} version status moderationReason product { ${PRODUCT_REF} }`;
const CONVERSATION = `id kind customerId counterpartId orderId lastMessageAt lastMessagePreview lastSeq unread product { ${PRODUCT_REF} }`;
const CHAT_MESSAGE = 'id conversationId senderId body attachments createdAt seq clientMessageId';

export const ProductsQuery = doc<{ products: T.ProductPage }, { categoryId?: T.ID | null; page?: number; limit?: number }>(
  `query Products($categoryId: ID, $page: Int! = 1, $limit: Int! = 20) {
    products(categoryId: $categoryId, page: $page, limit: $limit) { page limit totalItems totalPages items { ${PRODUCT_CARD} } }
  }`
);

export const ProductQuery = doc<{ product: T.Product | null }, { id?: T.ID; slug?: string }>(
  `query Product($id: ID, $slug: String) {
    product(id: $id, slug: $slug) {
      ${PRODUCT_CARD} sku description images brandName sellerId active
      stock { available status } categories { id name slug } tags { id name }
      ratingSummary { average count stars }
    }
  }`
);

export const ProductDetailQuery = doc<{ product: T.ProductDetail | null }, { slug: string }>(
  `query ProductDetail($slug: String!) {
    product(slug: $slug) {
      ${PRODUCT_CARD} sku description images brandName sellerId active parentId hasVariant
      stock { available status } categories { id name slug } tags { id name }
      ratingSummary { average count stars }
      attributes { group name value }
      specifications { name items { name value } }
      options { id name values }
      variants {
        id name slug sku thumbnail images price { ${MONEY} }
        options { optionId name value } stock { available status }
      }
    }
  }`
);

export const ProductRecommendationsQuery = doc<{ product: { recommendations: T.Recommendation[] } | null }, { productId: T.ID; kind: T.RecommendationKind; limit: number }>(
  `query ProductRecommendations($productId: ID!, $kind: RecommendationKind!, $limit: Int!) {
    product(id: $productId) { recommendations(kind: $kind, limit: $limit) { score reason product { ${PRODUCT_CARD} } } }
  }`
);

export const TrackProductViewMutation = doc<{ trackProductView: boolean }, { productId: T.ID }>(
  `mutation TrackProductView($productId: ID!) { trackProductView(productId: $productId) }`
);

export const SearchProductsQuery = doc<{ searchProducts: T.ProductCard[] }, { keyword: string }>(
  `query SearchProducts($keyword: String!) { searchProducts(keyword: $keyword) { ${PRODUCT_CARD} } }`
);

export const SearchCatalogQuery = doc<{ searchCatalog: T.ProductSearchResult }, { input: T.ProductSearchInput }>(
  `query SearchCatalog($input: ProductSearchInput!) {
    searchCatalog(input: $input) {
      page limit total items { ${PRODUCT_CARD} } brands { value count } categories { value count }
      attributes { key values { value count } } options { key values { value count } }
    }
  }`
);

export const SearchFacetsQuery = doc<{ searchCatalog: Pick<T.ProductSearchResult, 'attributes' | 'options'> }, { input: T.ProductSearchInput }>(
  `query SearchFacets($input: ProductSearchInput!) {
    searchCatalog(input: $input) { attributes { key values { value count } } options { key values { value count } } }
  }`
);

export const BrandsQuery = doc<{ brands: T.Brand[] }>(`query Brands { brands { id name slug image } }`);

export const BannersQuery = doc<{ banners: T.Banner[] }>(`query Banners { banners { id title imageUrl linkUrl } }`);

export const TrendingProductsQuery = doc<{ trendingProducts: T.Recommendation[] }, { categoryId?: T.ID | null; limit?: number }>(
  `query TrendingProducts($categoryId: ID, $limit: Int! = 12) {
    trendingProducts(categoryId: $categoryId, limit: $limit) { score reason product { ${PRODUCT_CARD} } }
  }`
);

export const RecommendedForYouQuery = doc<{ recommendedForYou: T.Recommendation[] }, { limit?: number }>(
  `query RecommendedForYou($limit: Int! = 12) { recommendedForYou(limit: $limit) { score reason product { ${PRODUCT_CARD} } } }`
);

export const CategoriesQuery = doc<{ categories: T.Category[] }, { parentId?: T.ID | null }>(`query Categories($parentId: ID) { categories(parentId: $parentId) { ${CATEGORY} } }`);

export const CategoryQuery = doc<{ category: T.Category | null }, { id?: T.ID; slug?: string }>(
  `query Category($id: ID, $slug: String) { category(id: $id, slug: $slug) { ${CATEGORY} } }`
);

export const MyCartQuery = doc<{ myCart: T.Cart }>(`query MyCart { myCart { ${CART} } }`);
export const AddToCartMutation = doc<{ addToCart: T.Cart }, { productId: T.ID; quantity: number }>(
  `mutation AddToCart($productId: ID!, $quantity: Int!) { addToCart(productId: $productId, quantity: $quantity) { ${CART} } }`
);
export const UpdateCartItemMutation = doc<{ updateCartItem: T.Cart }, { itemId: T.ID; quantity: number }>(
  `mutation UpdateCartItem($itemId: ID!, $quantity: Int!) { updateCartItem(itemId: $itemId, quantity: $quantity) { ${CART} } }`
);
export const RemoveCartItemMutation = doc<{ removeCartItem: T.Cart }, { itemId: T.ID }>(`mutation RemoveCartItem($itemId: ID!) { removeCartItem(itemId: $itemId) { ${CART} } }`);
export const ClearCartMutation = doc<{ clearCart: T.Cart }>(`mutation ClearCart { clearCart { ${CART} } }`);

export const MyAddressesQuery = doc<{
  me: { id: T.ID; shippingAddresses: T.ShippingAddress[]; defaultShippingAddress: T.ShippingAddress | null };
}>(`query MyAddresses { me { id shippingAddresses { ${ADDRESS} } defaultShippingAddress { ${ADDRESS} } } }`);
export const AddAddressMutation = doc<{ addShippingAddress: T.ShippingAddress }, { input: T.AddressInput; makeDefault?: boolean }>(
  `mutation AddAddress($input: AddressInput!, $makeDefault: Boolean! = false) { addShippingAddress(input: $input, makeDefault: $makeDefault) { ${ADDRESS} } }`
);
export const UpdateAddressMutation = doc<{ updateShippingAddress: T.ShippingAddress }, { id: T.ID; input: T.AddressInput }>(
  `mutation UpdateAddress($id: ID!, $input: AddressInput!) { updateShippingAddress(id: $id, input: $input) { ${ADDRESS} } }`
);
export const DeleteAddressMutation = doc<{ deleteShippingAddress: boolean }, { id: T.ID }>(`mutation DeleteAddress($id: ID!) { deleteShippingAddress(id: $id) }`);
export const SetDefaultAddressMutation = doc<{ setDefaultShippingAddress: T.ShippingAddress }, { id: T.ID }>(
  `mutation SetDefaultAddress($id: ID!) { setDefaultShippingAddress(id: $id) { ${ADDRESS} } }`
);

export const MyWishlistQuery = doc<{ me: { id: T.ID; wishlist: T.WishlistPage } }, { page?: number; size?: number }>(
  `query MyWishlist($page: Int! = 1, $size: Int! = 20) { me { id wishlist(page: $page, size: $size) { total items { addedAt product { ${PRODUCT_CARD} } } } } }`
);
export const AddToWishlistMutation = doc<{ addToWishlist: boolean }, { productId: T.ID }>(`mutation AddToWishlist($productId: ID!) { addToWishlist(productId: $productId) }`);
export const RemoveFromWishlistMutation = doc<{ removeFromWishlist: boolean }, { productId: T.ID }>(
  `mutation RemoveFromWishlist($productId: ID!) { removeFromWishlist(productId: $productId) }`
);

export const RecentSearchesQuery = doc<{ me: { id: T.ID; recentSearches: T.SearchEntry[] } }, { limit?: number }>(
  `query RecentSearches($limit: Int! = 10) { me { id recentSearches(limit: $limit) { keyword searchedAt } } }`
);
export const RecordSearchMutation = doc<{ recordSearch: boolean }, { keyword: string }>(`mutation RecordSearch($keyword: String!) { recordSearch(keyword: $keyword) }`);
export const TrendingSearchesQuery = doc<{ trendingSearches: string[] }, { limit?: number }>(`query TrendingSearches($limit: Int! = 10) { trendingSearches(limit: $limit) }`);
export const RemoveSearchMutation = doc<{ removeSearch: boolean }, { keyword: string }>(`mutation RemoveSearch($keyword: String!) { removeSearch(keyword: $keyword) }`);

// ---------- đánh giá ----------
export const ProductReviewsQuery = doc<
  { product: { id: T.ID; ratingSummary: T.RatingSummary; reviews: T.ReviewPage } | null },
  { productId: T.ID; page?: number; size?: number; rating?: number | null; withMedia?: boolean; sort?: T.ReviewSort }
>(
  `query ProductReviews($productId: ID!, $page: Int! = 1, $size: Int! = 5, $rating: Int, $withMedia: Boolean! = false, $sort: ReviewSort! = HELPFUL) {
    product(id: $productId) {
      id ratingSummary { average count stars }
      reviews(page: $page, size: $size, rating: $rating, withMedia: $withMedia, sort: $sort) { total items { ${REVIEW} } }
    }
  }`
);

export const SubmitReviewMutation = doc<{ submitReview: T.MyReview }, { input: T.SubmitReviewInput }>(
  `mutation SubmitReview($input: SubmitReviewInput!) { submitReview(input: $input) { ${MY_REVIEW} } }`
);
export const EditReviewMutation = doc<{ editReview: T.MyReview }, { id: T.ID; input: T.EditReviewInput; version: number }>(
  `mutation EditReview($id: ID!, $input: EditReviewInput!, $version: Int!) { editReview(id: $id, input: $input, version: $version) { ${MY_REVIEW} } }`
);
export const DeleteMyReviewMutation = doc<{ deleteMyReview: boolean }, { id: T.ID }>(`mutation DeleteMyReview($id: ID!) { deleteMyReview(id: $id) }`);
export const MarkReviewHelpfulMutation = doc<{ markReviewHelpful: boolean }, { id: T.ID }>(`mutation MarkReviewHelpful($id: ID!) { markReviewHelpful(id: $id) }`);
export const MyReviewsQuery = doc<{ myReviews: { total: number; items: T.MyReview[] } }, { page?: number; size?: number }>(
  `query MyReviews($page: Int! = 1, $size: Int! = 10) { myReviews(page: $page, size: $size) { total items { ${MY_REVIEW} } } }`
);
export const MyPendingReviewsQuery = doc<{ myPendingReviews: T.PendingReview[] }, { limit?: number }>(
  `query MyPendingReviews($limit: Int! = 20) { myPendingReviews(limit: $limit) { orderId purchasedAt product { ${PRODUCT_REF} } } }`
);

export const MyNotificationsQuery = doc<{ myNotifications: T.NotificationPage; unreadNotificationCount: number }, { page?: number; size?: number; unreadOnly?: boolean }>(
  `query MyNotifications($page: Int! = 1, $size: Int! = 20, $unreadOnly: Boolean! = false) {
    myNotifications(page: $page, size: $size, unreadOnly: $unreadOnly) { total items { ${NOTIFICATION} } }
    unreadNotificationCount
  }`
);
export const MarkNotificationsReadMutation = doc<{ markNotificationsRead: number }, { ids?: T.ID[] | null }>(
  `mutation MarkNotificationsRead($ids: [ID!]) { markNotificationsRead(ids: $ids) }`
);
export const NotificationAddedSubscription = doc<{ notificationAdded: T.Notification }>(`subscription NotificationAdded { notificationAdded { ${NOTIFICATION} } }`);

export const MyNotificationPreferencesQuery = doc<{ myNotificationPreferences: T.NotificationPreferences }>(
  `query MyNotificationPreferences {
    myNotificationPreferences { settings { category channel enabled editable } quietHours { start end timezone } }
  }`
);
export const UpdateNotificationPreferencesMutation = doc<
  { updateNotificationPreferences: T.NotificationPreferences },
  { settings: T.SettingInput[]; quietHours?: T.QuietHours | null; clearQuietHours?: boolean }
>(
  `mutation UpdateNotificationPreferences($settings: [SettingInput!]!, $quietHours: QuietHoursInput, $clearQuietHours: Boolean! = false) {
    updateNotificationPreferences(settings: $settings, quietHours: $quietHours, clearQuietHours: $clearQuietHours) {
      settings { category channel enabled editable } quietHours { start end timezone }
    }
  }`
);
export const RegisterWebPushMutation = doc<{ registerWebPush: boolean }, { subscription: T.WebPushInput }>(
  `mutation RegisterWebPush($subscription: WebPushInput!) { registerWebPush(subscription: $subscription) }`
);
export const UnregisterWebPushMutation = doc<{ unregisterDevice: boolean }, { endpoint: string }>(
  `mutation UnregisterWebPush($endpoint: String!) { unregisterDevice(webPushEndpoint: $endpoint) }`
);

export const MyConversationsQuery = doc<{ myConversations: T.ConversationPage; unreadMessageCount: number }, { page?: number; size?: number }>(
  `query MyConversations($page: Int! = 1, $size: Int! = 20) {
    myConversations(page: $page, size: $size) { total items { ${CONVERSATION} } }
    unreadMessageCount
  }`
);
export const UnreadMessageCountQuery = doc<{ unreadMessageCount: number }>(`query UnreadMessageCount { unreadMessageCount }`);
export const ConversationQuery = doc<{ conversation: T.Conversation }, { id: T.ID }>(`query Conversation($id: ID!) { conversation(id: $id) { ${CONVERSATION} } }`);
export const MessagesQuery = doc<{ messages: T.ChatMessage[] }, { conversationId: T.ID; beforeSeq?: number | null; limit?: number }>(
  `query Messages($conversationId: ID!, $beforeSeq: Int, $limit: Int! = 30) {
    messages(conversationId: $conversationId, beforeSeq: $beforeSeq, limit: $limit) { ${CHAT_MESSAGE} }
  }`
);
export const SendMessageMutation = doc<{ sendMessage: T.ChatMessage }, { conversationId: T.ID; message: T.MessageInput }>(
  `mutation SendMessage($conversationId: ID!, $message: MessageInput!) { sendMessage(conversationId: $conversationId, message: $message) { ${CHAT_MESSAGE} } }`
);
export const MarkConversationReadMutation = doc<{ markConversationRead: boolean }, { conversationId: T.ID; seq: number }>(
  `mutation MarkConversationRead($conversationId: ID!, $seq: Int!) { markConversationRead(conversationId: $conversationId, seq: $seq) }`
);
export const ContactSellerMutation = doc<{ contactSeller: T.StartConversationResult }, { productId: T.ID; message: T.MessageInput }>(
  `mutation ContactSeller($productId: ID!, $message: MessageInput!) {
    contactSeller(productId: $productId, message: $message) { conversation { ${CONVERSATION} } message { ${CHAT_MESSAGE} } }
  }`
);
export const ContactSupportMutation = doc<{ contactSupport: T.StartConversationResult }, { orderId?: T.ID | null; message: T.MessageInput }>(
  `mutation ContactSupport($orderId: ID, $message: MessageInput!) {
    contactSupport(orderId: $orderId, message: $message) { conversation { ${CONVERSATION} } message { ${CHAT_MESSAGE} } }
  }`
);

export const MyOrdersQuery = doc<{ myOrders: T.OrderSummary[] }, { limit?: number }>(
  `query MyOrders($limit: Int! = 20) { myOrders(limit: $limit) { orderCode status itemCount placedAt total { ${MONEY} } } }`
);
export const OrderQuery = doc<{ order: T.Order }, { orderCode: string }>(
  `query Order($orderCode: String!) {
    order(orderCode: $orderCode) {
      orderId orderCode status placedAt paymentMethod promotionCode note cancelReason
      subtotal { ${MONEY} } discount { ${MONEY} } total { ${MONEY} }
      shippingAddress { fullName phone line1 line2 ward district city country postalCode }
      lines { name sku quantity unitPrice { ${MONEY} } total { ${MONEY} } product { id slug thumbnail } }
    }
  }`
);
export const CancelOrderMutation = doc<{ cancelOrder: Pick<T.Order, 'orderCode' | 'status'> }, { orderCode: string; reason?: string | null }>(
  `mutation CancelOrder($orderCode: String!, $reason: String) { cancelOrder(orderCode: $orderCode, reason: $reason) { orderCode status } }`
);
export const QuotePromotionQuery = doc<{ quotePromotion: T.PromotionQuote }, { code: string }>(
  `query QuotePromotion($code: String!) { quotePromotion(code: $code) { valid reason subtotal { ${MONEY} } discount { ${MONEY} } total { ${MONEY} } } }`
);
const CHECKOUT_RESULT = `checkoutSessionId status orderId orderCode failureReason checkoutUrl promotionCode promotionError expiresAt
  subtotal { ${MONEY} } discount { ${MONEY} } shippingFee { ${MONEY} } tax { ${MONEY} } total { ${MONEY} }
  shippingOptions { carrier serviceCode serviceName estimatedDaysMin estimatedDaysMax selected fee { ${MONEY} } }`;

export const CheckoutMutation = doc<{ checkout: T.CheckoutResult }, { input: T.CheckoutInput }>(
  `mutation Checkout($input: CheckoutInput!) { checkout(input: $input) { ${CHECKOUT_RESULT} } }`
);
export const OpenCheckoutMutation = doc<{ openCheckout: T.CheckoutResult }, { input: T.OpenCheckoutInput }>(
  `mutation OpenCheckout($input: OpenCheckoutInput!) { openCheckout(input: $input) { ${CHECKOUT_RESULT} } }`
);
export const UpdateCheckoutMutation = doc<{ updateCheckout: T.CheckoutResult }, { id: T.ID; input: T.UpdateCheckoutInput }>(
  `mutation UpdateCheckout($id: ID!, $input: UpdateCheckoutInput!) { updateCheckout(id: $id, input: $input) { ${CHECKOUT_RESULT} } }`
);
export const PlaceCheckoutMutation = doc<{ placeCheckout: T.CheckoutResult }, { id: T.ID; input: T.PlaceCheckoutInput }>(
  `mutation PlaceCheckout($id: ID!, $input: PlaceCheckoutInput!) { placeCheckout(id: $id, input: $input) { ${CHECKOUT_RESULT} } }`
);
export const CheckoutProgressQuery = doc<{ checkoutProgress: T.CheckoutProgress }, { orderCode: string }>(
  `query CheckoutProgress($orderCode: String!) { checkoutProgress(orderCode: $orderCode) { orderCode orderStatus step failureReason paymentRedirectUrl } }`
);

// ---------- hỏi đáp sản phẩm ----------
const ANSWER = 'id content authorName role verifiedBuyer createdAt';
const QUESTION = `id content authorName answerCount createdAt answers { ${ANSWER} }`;

export const ProductQuestionsQuery = doc<{ product: { id: T.ID; questions: T.ProductQuestionPage } | null }, { productId: T.ID; page?: number; size?: number }>(
  `query ProductQuestions($productId: ID!, $page: Int! = 1, $size: Int! = 5) {
    product(id: $productId) { id questions(page: $page, size: $size) { total items { ${QUESTION} } } }
  }`
);
export const AskProductQuestionMutation = doc<{ askProductQuestion: T.ProductQuestion }, { productId: T.ID; content: string }>(
  `mutation AskProductQuestion($productId: ID!, $content: String!) { askProductQuestion(productId: $productId, content: $content) { ${QUESTION} } }`
);
export const AnswerProductQuestionMutation = doc<{ answerProductQuestion: T.ProductAnswer }, { questionId: T.ID; content: string }>(
  `mutation AnswerProductQuestion($questionId: ID!, $content: String!) { answerProductQuestion(questionId: $questionId, content: $content) { ${ANSWER} } }`
);

// ---------- báo khi có hàng ----------
export const HasStockAlertQuery = doc<{ hasStockAlert: boolean }, { productId: T.ID }>(`query HasStockAlert($productId: ID!) { hasStockAlert(productId: $productId) }`);
export const SubscribeStockAlertMutation = doc<{ subscribeStockAlert: boolean }, { productId: T.ID }>(
  `mutation SubscribeStockAlert($productId: ID!) { subscribeStockAlert(productId: $productId) }`
);
export const UnsubscribeStockAlertMutation = doc<{ unsubscribeStockAlert: boolean }, { productId: T.ID }>(
  `mutation UnsubscribeStockAlert($productId: ID!) { unsubscribeStockAlert(productId: $productId) }`
);
