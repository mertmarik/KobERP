import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/dio_client.dart';

class DashboardSummary {
  final double totalRevenue;
  final double totalExpenses;
  final double netProfit;
  final double growthRate;
  final String profitStatus;

  DashboardSummary({
    required this.totalRevenue,
    required this.totalExpenses,
    required this.netProfit,
    required this.growthRate,
    required this.profitStatus,
  });

  factory DashboardSummary.fromJson(Map<String, dynamic> s, Map<String, dynamic> p) {
    return DashboardSummary(
      totalRevenue: (s['totalRevenue'] ?? 0).toDouble(),
      totalExpenses: (s['totalExpenses'] ?? 0).toDouble(),
      netProfit: (s['netProfit'] ?? 0).toDouble(),
      growthRate: (p['growthRate'] ?? 0).toDouble(),
      profitStatus: p['profitStatus'] ?? 'Neutral',
    );
  }
}

final dashboardProvider = FutureProvider.autoDispose<DashboardSummary>((ref) async {
  final dio = ref.watch(dioProvider);
  final responses = await Future.wait([
    dio.get('/dashboard/summary'),
    dio.get('/dashboard/performance'),
  ]);
  return DashboardSummary.fromJson(
    responses[0].data as Map<String, dynamic>,
    responses[1].data as Map<String, dynamic>,
  );
});

// Open ticket count — uses dashboard/stats endpoint (single number, no large list transfer)
final openTicketCountProvider = FutureProvider.autoDispose<int>((ref) async {
  final dio = ref.watch(dioProvider);
  final res = await dio.get('/api/tickets/dashboard/stats');
  final data = res.data as Map<String, dynamic>;
  return (data['openTickets'] as num?)?.toInt() ?? 0;
});

// Pending expense count
final pendingExpenseCountProvider = FutureProvider.autoDispose<int>((ref) async {
  final dio = ref.watch(dioProvider);
  final res = await dio.get('/api/expenses/reports/pending-approval');
  final list = (res.data as List?) ?? [];
  return list.length;
});

// Total sales count
final totalSalesCountProvider = FutureProvider.autoDispose<int>((ref) async {
  final dio = ref.watch(dioProvider);
  final res = await dio.get('/api/sales/summary');
  final data = res.data as Map<String, dynamic>;
  return (data['totalSales'] as num?)?.toInt() ?? 0;
});
