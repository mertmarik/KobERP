import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:dio/dio.dart';
import '../../../core/network/dio_client.dart';
import '../../../core/auth/auth_provider.dart';
import '../models/ticket_model.dart';

// All tickets (or filtered by technician)
final ticketListProvider = FutureProvider.autoDispose.family<List<ServiceTicket>, String?>(
  (ref, statusFilter) async {
    final dio = ref.watch(dioProvider);
    final authState = ref.watch(authStateProvider);

    Response res;
    if (statusFilter != null && statusFilter.isNotEmpty) {
      res = await dio.get('/api/tickets/status/$statusFilter');
    } else if (authState.role == 'TECHNICIAN' && authState.userId != null) {
      res = await dio.get('/api/tickets/technician/${authState.userId}');
    } else {
      res = await dio.get('/api/tickets');
    }

    final list = res.data as List;
    return list.map((e) => ServiceTicket.fromJson(e as Map<String, dynamic>)).toList();
  },
);

// Single ticket detail
final ticketDetailProvider = FutureProvider.autoDispose.family<ServiceTicket, int>(
  (ref, ticketId) async {
    final dio = ref.watch(dioProvider);
    final res = await dio.get('/api/tickets/$ticketId');
    return ServiceTicket.fromJson(res.data as Map<String, dynamic>);
  },
);

// Comments for a ticket
final ticketCommentsProvider = FutureProvider.autoDispose.family<List<TicketComment>, int>(
  (ref, ticketId) async {
    final dio = ref.watch(dioProvider);
    final res = await dio.get('/api/tickets/$ticketId/comments');
    final list = res.data as List;
    return list.map((e) => TicketComment.fromJson(e as Map<String, dynamic>)).toList();
  },
);

// Ticket operations
class TicketRepository {
  final Dio _dio;
  final AuthState _authState;

  TicketRepository(this._dio, this._authState);

  Future<ServiceTicket> createTicket(Map<String, dynamic> data) async {
    final res = await _dio.post('/api/tickets', data: data);
    return ServiceTicket.fromJson(res.data as Map<String, dynamic>);
  }

  Future<ServiceTicket> updateStatus(int id, String newStatus) async {
    final res = await _dio.put('/api/tickets/$id/status', data: {'status': newStatus});
    return ServiceTicket.fromJson(res.data as Map<String, dynamic>);
  }

  Future<ServiceTicket> assignTechnician(int id) async {
    final res = await _dio.put('/api/tickets/$id/assign', data: {
      'technicianId': _authState.userId,
      'technicianName': _authState.name ?? '',
    });
    return ServiceTicket.fromJson(res.data as Map<String, dynamic>);
  }

  Future<TicketComment> addComment(int ticketId, String content) async {
    final res = await _dio.post('/api/tickets/$ticketId/comments', data: {
      'ticketId': ticketId,
      'author': _authState.name ?? _authState.email ?? 'Kullanıcı',
      'content': content,
    });
    return TicketComment.fromJson(res.data as Map<String, dynamic>);
  }
}

final ticketRepositoryProvider = Provider.autoDispose<TicketRepository>((ref) {
  return TicketRepository(ref.watch(dioProvider), ref.watch(authStateProvider));
});

// Active status filter
final ticketStatusFilterProvider = StateProvider<String?>((ref) => null);
