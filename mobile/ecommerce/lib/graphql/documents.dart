// Operation gửi tới supergraph storefront (platform/graphql/storefront/supergraph.graphql).
// Giữ đồng bộ với storefront mobile Expo/web khi đổi trường; persisted operations sẽ khoá các chuỗi này.

const _money = 'amount currency formatted';
const _productCard =
    'id name slug thumbnail price { $_money } originalPrice { $_money } discountPercent ratingSummary { average count } inWishlist';
const _productRef = 'id name slug thumbnail';
const _category = 'id name slug image parentId children { id name slug image }';
const _cart =
    'id itemCount checkoutReady subtotal { $_money } lines { id quantity purchasable issue unitPrice { $_money } lineTotal { $_money } product { $_productRef } }';
const _address = 'id label fullName phoneNumber addressLine postalCode countryCode isDefault';
const _checkoutResult = 'checkoutSessionId orderCode status failureReason checkoutUrl';

// ---------- trang chủ, danh mục, tìm kiếm ----------
const homeQuery =
    '''
query MobileHome(\$limit: Int!) {
  banners { id title imageUrl linkUrl }
  categories { $_category }
  trendingProducts(limit: \$limit) { product { $_productCard } }
}''';

const recommendedForYouQuery =
    'query RecommendedForYou(\$limit: Int!) { recommendedForYou(limit: \$limit) { product { $_productCard } } }';

const categoryQuery = 'query Category(\$id: ID, \$slug: String) { category(id: \$id, slug: \$slug) { $_category } }';

const searchCatalogQuery =
    'query SearchCatalog(\$input: ProductSearchInput!) { searchCatalog(input: \$input) { page limit total items { $_productCard } } }';

const trendingSearchesQuery = 'query TrendingSearches(\$limit: Int!) { trendingSearches(limit: \$limit) }';

const recentSearchesQuery =
    'query RecentSearches(\$limit: Int!) { me { id recentSearches(limit: \$limit) { keyword } } }';

const recordSearchMutation = 'mutation RecordSearch(\$keyword: String!) { recordSearch(keyword: \$keyword) }';

// ---------- sản phẩm ----------
const productDetailQuery =
    '''
query ProductDetail(\$id: ID, \$slug: String) {
  product(id: \$id, slug: \$slug) {
    $_productCard sku description images brandName active hasVariant
    stock { available status }
    attributes { group name value }
    options { id name values }
    variants { id name sku thumbnail images price { $_money } options { optionId value } stock { available status } }
  }
}''';

const similarProductsQuery =
    'query SimilarProducts(\$productId: ID!, \$limit: Int!) { product(id: \$productId) { id recommendations(kind: SIMILAR, limit: \$limit) { product { $_productCard } } } }';

const trackProductViewMutation =
    'mutation TrackProductView(\$productId: ID!) { trackProductView(productId: \$productId) }';

// ---------- giỏ hàng ----------
const myCartQuery = 'query MyCart { myCart { $_cart } }';
const addToCartMutation =
    'mutation AddToCart(\$productId: ID!, \$quantity: Int!) { addToCart(productId: \$productId, quantity: \$quantity) { $_cart } }';
const updateCartItemMutation =
    'mutation UpdateCartItem(\$itemId: ID!, \$quantity: Int!) { updateCartItem(itemId: \$itemId, quantity: \$quantity) { $_cart } }';
const removeCartItemMutation = 'mutation RemoveCartItem(\$itemId: ID!) { removeCartItem(itemId: \$itemId) { $_cart } }';

// ---------- yêu thích ----------
const myWishlistQuery =
    'query MyWishlist(\$page: Int!, \$size: Int!) { me { id wishlist(page: \$page, size: \$size) { total items { product { $_productCard } } } } }';
const addToWishlistMutation = 'mutation AddToWishlist(\$productId: ID!) { addToWishlist(productId: \$productId) }';
const removeFromWishlistMutation =
    'mutation RemoveFromWishlist(\$productId: ID!) { removeFromWishlist(productId: \$productId) }';

// ---------- địa chỉ ----------
const myAddressesQuery = 'query MyAddresses { me { id shippingAddresses { $_address } } }';
const addAddressMutation =
    'mutation AddAddress(\$input: AddressInput!, \$makeDefault: Boolean!) { addShippingAddress(input: \$input, makeDefault: \$makeDefault) { $_address } }';
const updateAddressMutation =
    'mutation UpdateAddress(\$id: ID!, \$input: AddressInput!) { updateShippingAddress(id: \$id, input: \$input) { $_address } }';
const deleteAddressMutation = 'mutation DeleteAddress(\$id: ID!) { deleteShippingAddress(id: \$id) }';
const setDefaultAddressMutation =
    'mutation SetDefaultAddress(\$id: ID!) { setDefaultShippingAddress(id: \$id) { $_address } }';

// ---------- đặt hàng, đơn hàng ----------
const quotePromotionQuery =
    'query QuotePromotion(\$code: String!) { quotePromotion(code: \$code) { valid reason subtotal { $_money } discount { $_money } total { $_money } } }';
const checkoutMutation = 'mutation Checkout(\$input: CheckoutInput!) { checkout(input: \$input) { $_checkoutResult } }';
const checkoutSessionQuery = 'query CheckoutSession(\$id: ID!) { checkoutSession(id: \$id) { $_checkoutResult } }';
const checkoutProgressQuery =
    'query CheckoutProgress(\$orderCode: String!) { checkoutProgress(orderCode: \$orderCode) { orderCode orderStatus failureReason paymentRedirectUrl } }';
const myOrdersQuery =
    'query MyOrders(\$limit: Int!) { myOrders(limit: \$limit) { orderCode status itemCount placedAt total { $_money } } }';
const orderQuery =
    '''
query Order(\$orderCode: String!) {
  order(orderCode: \$orderCode) {
    orderCode status placedAt paymentMethod promotionCode note cancelReason
    subtotal { $_money } discount { $_money } total { $_money }
    shippingAddress { fullName phone line1 line2 city country postalCode }
    lines { name sku quantity unitPrice { $_money } total { $_money } product { $_productRef } }
  }
}''';
const cancelOrderMutation =
    'mutation CancelOrder(\$orderCode: String!, \$reason: String) { cancelOrder(orderCode: \$orderCode, reason: \$reason) { orderCode status } }';
