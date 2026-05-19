import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/theme.dart';
import '../../../shared/widgets/common_widgets.dart';
import '../models/expense_model.dart';
import '../providers/expense_provider.dart';

class ExpenseListScreen extends ConsumerWidget {
  const ExpenseListScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final statusFilter = ref.watch(expenseStatusFilterProvider);
    final expensesAsync = ref.watch(expenseListProvider(statusFilter));

    return Scaffold(
      backgroundColor: AppTheme.bgDark,
      appBar: AppBar(
        title: const Text('Masraf Raporları'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () => ref.invalidate(expenseListProvider),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => context.go('/expenses/new'),
        icon: const Icon(Icons.add),
        label: const Text('Yeni Rapor'),
      ),
      body: Column(
        children: [
          _FilterBar(current: statusFilter),
          Expanded(
            child: expensesAsync.when(
              data: (expenses) {
                if (expenses.isEmpty) {
                  return EmptyState(
                    icon: Icons.receipt_long_rounded,
                    title: 'Masraf raporu bulunamadı',
                    subtitle: 'Yeni bir masraf raporu oluşturun.',
                    actionLabel: 'Yeni Rapor',
                    onAction: () => context.go('/expenses/new'),
                  );
                }
                return RefreshIndicator(
                  onRefresh: () async => ref.invalidate(expenseListProvider),
                  color: AppTheme.primary,
                  backgroundColor: AppTheme.cardDark,
                  child: ListView.builder(
                    padding: const EdgeInsets.fromLTRB(14, 8, 14, 100),
                    itemCount: expenses.length,
                    itemBuilder: (_, i) => _ExpenseCard(expense: expenses[i]),
                  ),
                );
              },
              loading: () => ListView(
                padding: const EdgeInsets.all(14),
                children: const [
                  LoadingShimmer(height: 90),
                  LoadingShimmer(height: 90),
                  LoadingShimmer(height: 90),
                ],
              ),
              error: (e, _) => ErrorRetry(
                message: 'Masraf raporları yüklenemedi',
                onRetry: () => ref.invalidate(expenseListProvider),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _FilterBar extends ConsumerWidget {
  final String? current;
  const _FilterBar({required this.current});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final filters = [
      (null, 'Tümü'),
      ('TASLAK', 'Taslak'),
      ('ONAY_BEKLIYOR', 'Bekliyor'),
      ('YONETICI_ONAYLADI', 'Onaylandı'),
      ('ODENDI', 'Ödendi'),
      ('REDDEDILDI', 'Reddedildi'),
    ];

    return Container(
      height: 44,
      color: AppTheme.bgDark,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
        separatorBuilder: (_, __) => const SizedBox(width: 6),
        itemCount: filters.length,
        itemBuilder: (context, i) {
          final (value, label) = filters[i];
          final isSelected = current == value;
          return GestureDetector(
            onTap: () => ref.read(expenseStatusFilterProvider.notifier).state = value,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
              decoration: BoxDecoration(
                color: isSelected ? AppTheme.primary : AppTheme.cardDark,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: isSelected ? AppTheme.primary : AppTheme.border),
              ),
              child: Text(
                label,
                style: TextStyle(
                  color: isSelected ? Colors.white : AppTheme.textSecondary,
                  fontSize: 12,
                  fontWeight: isSelected ? FontWeight.w600 : FontWeight.normal,
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}

class _ExpenseCard extends ConsumerWidget {
  final ExpenseReport expense;
  const _ExpenseCard({required this.expense});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final status = expense.statusEnum;

    return KobCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              StatusBadge(
                  label: status.label, bgColor: status.bgColor, textColor: status.color),
              const Spacer(),
              if (expense.reportNo != null)
                Text(expense.reportNo!,
                    style: const TextStyle(
                        color: AppTheme.textSecondary,
                        fontSize: 11,
                        fontFamily: 'monospace')),
            ],
          ),
          const SizedBox(height: 6),
          Text(expense.title,
              style: const TextStyle(
                  color: AppTheme.textPrimary,
                  fontSize: 14,
                  fontWeight: FontWeight.w600)),
          if (expense.totalAmount != null) ...[
            const SizedBox(height: 6),
            Row(
              children: [
                const Icon(Icons.payments_rounded, size: 14, color: AppTheme.textSecondary),
                const SizedBox(width: 4),
                Text(
                  '${expense.totalAmount!.toStringAsFixed(2)} ${expense.currency ?? 'TRY'}',
                  style: const TextStyle(
                      color: AppTheme.primary,
                      fontSize: 15,
                      fontWeight: FontWeight.bold),
                ),
              ],
            ),
          ],
          if (expense.status == 'TASLAK') ...[
            const SizedBox(height: 8),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                onPressed: () async {
                  if (expense.id == null) return;
                  final messenger = ScaffoldMessenger.of(context);
                  try {
                    await ref.read(expenseRepositoryProvider).submitReport(expense.id!);
                    ref.invalidate(expenseListProvider);
                    messenger.showSnackBar(
                      const SnackBar(
                          content: Text('Rapor gönderildi'),
                          backgroundColor: AppTheme.successBg),
                    );
                  } catch (e) {
                    messenger.showSnackBar(
                      SnackBar(content: Text('Hata: $e'), backgroundColor: AppTheme.dangerBg),
                    );
                  }
                },
                icon: const Icon(Icons.send_rounded, size: 14),
                label: const Text('Onaya Gönder', style: TextStyle(fontSize: 12)),
                style: ElevatedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(vertical: 8),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}
