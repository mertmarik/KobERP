import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:dio/dio.dart';
import '../../../core/network/dio_client.dart';
import '../models/expense_model.dart';

final expenseListProvider = FutureProvider.autoDispose.family<List<ExpenseReport>, String?>(
  (ref, status) async {
    final dio = ref.watch(dioProvider);
    final Map<String, dynamic> params = {};
    if (status != null && status.isNotEmpty) params['status'] = status;
    final res = await dio.get('/api/expenses/reports', queryParameters: params);
    final list = res.data as List;
    return list.map((e) => ExpenseReport.fromJson(e as Map<String, dynamic>)).toList();
  },
);

class ExpenseRepository {
  final Dio _dio;
  ExpenseRepository(this._dio);

  Future<ExpenseReport> createReport(Map<String, dynamic> data) async {
    final res = await _dio.post('/api/expenses/reports', data: data);
    return ExpenseReport.fromJson(res.data as Map<String, dynamic>);
  }

  Future<void> submitReport(int id) async {
    await _dio.put('/api/expenses/reports/$id/submit');
  }

  Future<void> approveReport(int id) async {
    await _dio.put('/api/expenses/reports/$id/manager-approve');
  }

  Future<void> rejectReport(int id) async {
    await _dio.put('/api/expenses/reports/$id/reject');
  }
}

final expenseRepositoryProvider = Provider.autoDispose<ExpenseRepository>(
  (ref) => ExpenseRepository(ref.watch(dioProvider)),
);

final expenseStatusFilterProvider = StateProvider<String?>((ref) => null);
