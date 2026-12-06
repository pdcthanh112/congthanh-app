/// Hạn chờ một request GraphQL; mạng di động chậm nên rộng hơn web.
const requestTimeout = Duration(seconds: 15);

/// Làm mới access token sớm trước khi hết hạn để request đang bay không bị 401.
const tokenRefreshLeeway = Duration(seconds: 30);

const pageSize = 20;
const homeSectionSize = 12;
const searchDebounce = Duration(milliseconds: 350);

/// Poll tiến trình saga đặt hàng (checkoutProgress được thiết kế để poll mỗi 1-2 giây).
const checkoutPollInterval = Duration(seconds: 2);

/// Phiên chờ duyệt đổi chậm nên poll thưa hơn.
const checkoutReviewPollInterval = Duration(seconds: 10);

const maxCartQuantity = 99;
const orderListSize = 50;

/// Quá hạn này mà saga chưa tới trạng thái cuối thì dừng poll, để khách xem tiếp ở trang đơn hàng.
const checkoutPollTimeout = Duration(minutes: 2);

/// Phiên chờ duyệt thủ công có thể lâu; chỉ chờ trong màn hình một lúc rồi để khách quay lại sau.
const checkoutReviewPollTimeout = Duration(minutes: 5);
