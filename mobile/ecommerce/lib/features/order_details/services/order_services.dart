import '../../../constants/limits.dart';
import '../../../graphql/client.dart';
import '../../../graphql/documents.dart';
import '../../../models/json.dart';
import '../../../models/order.dart';

class OrderService {
  OrderService(this._client);

  final GraphQLClient _client;

  Future<List<OrderSummary>> myOrders() async =>
      (await _client.request(myOrdersQuery, {'limit': orderListSize})).list('myOrders', OrderSummary.fromJson);

  Future<Order> order(String orderCode) async =>
      Order.fromJson((await _client.request(orderQuery, {'orderCode': orderCode})).object('order'));

  Future<void> cancel(String orderCode, {String? reason}) =>
      _client.request(cancelOrderMutation, {'orderCode': orderCode, 'reason': reason});
}
