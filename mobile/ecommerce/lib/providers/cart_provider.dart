import 'package:flutter/foundation.dart';

import '../features/cart/services/cart_services.dart';
import '../models/cart.dart';

/// Giỏ hàng của khách đang đăng nhập; dùng chung cho tab giỏ, badge và nút thêm vào giỏ.
class CartProvider extends ChangeNotifier {
  CartProvider(this._service);

  final CartService _service;

  Cart _cart = Cart.empty;
  bool _loading = false;
  Object? _error;

  Cart get cart => _cart;
  bool get loading => _loading;
  Object? get error => _error;

  /// Tải lại từ server; lỗi giữ trong [error] để màn hình hiện nút thử lại.
  Future<void> refresh() async {
    _loading = true;
    _error = null;
    notifyListeners();
    try {
      _cart = await _service.myCart();
    } on Object catch (e) {
      _error = e;
    } finally {
      _loading = false;
      notifyListeners();
    }
  }

  /// Xoá giỏ trong máy khi đăng xuất; giỏ trên server vẫn giữ.
  void clear() {
    _cart = Cart.empty;
    _error = null;
    notifyListeners();
  }

  /// Ba thao tác dưới ném lỗi cho màn hình gọi tự báo; giỏ chỉ đổi khi server nhận.
  Future<void> add(String productId, int quantity) => _apply(_service.add(productId, quantity));

  Future<void> update(String itemId, int quantity) => _apply(_service.update(itemId, quantity));

  Future<void> remove(String itemId) => _apply(_service.remove(itemId));

  Future<void> _apply(Future<Cart> next) async {
    _cart = await next;
    notifyListeners();
  }
}
