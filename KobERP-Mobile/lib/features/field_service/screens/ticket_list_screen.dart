import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../app/theme.dart';
import '../../../shared/widgets/common_widgets.dart';
import '../models/ticket_model.dart';
import '../providers/ticket_provider.dart';

class TicketListScreen extends ConsumerWidget {
  const TicketListScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final statusFilter = ref.watch(ticketStatusFilterProvider);
    final ticketsAsync = ref.watch(ticketListProvider(statusFilter));

    return Scaffold(
      backgroundColor: AppTheme.bgDark,
      appBar: AppBar(
        title: const Text('Servis Biletleri'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () => ref.invalidate(ticketListProvider),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => context.go('/tickets/new'),
        icon: const Icon(Icons.add),
        label: const Text('Yeni Bilet'),
      ),
      body: Column(
        children: [
          _StatusFilterBar(current: statusFilter),
          Expanded(
            child: ticketsAsync.when(
              data: (tickets) {
                if (tickets.isEmpty) {
                  return EmptyState(
                    icon: Icons.build_circle_outlined,
                    title: 'Bilet bulunamadı',
                    subtitle: 'Seçili filtre için servis bileti yok.',
                    actionLabel: 'Yeni Bilet Oluştur',
                    onAction: () => context.go('/tickets/new'),
                  );
                }
                return RefreshIndicator(
                  onRefresh: () async => ref.invalidate(ticketListProvider),
                  color: AppTheme.primary,
                  backgroundColor: AppTheme.cardDark,
                  child: ListView.builder(
                    padding: const EdgeInsets.fromLTRB(14, 8, 14, 100),
                    itemCount: tickets.length,
                    itemBuilder: (context, index) => _TicketCard(ticket: tickets[index]),
                  ),
                );
              },
              loading: () => ListView(
                padding: const EdgeInsets.all(14),
                children: const [
                  LoadingShimmer(height: 100),
                  LoadingShimmer(height: 100),
                  LoadingShimmer(height: 100),
                ],
              ),
              error: (e, _) => ErrorRetry(
                message: 'Biletler yüklenemedi',
                onRetry: () => ref.invalidate(ticketListProvider),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _StatusFilterBar extends ConsumerWidget {
  final String? current;
  const _StatusFilterBar({required this.current});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final filters = [
      (null, 'Tümü'),
      ('OPEN', 'Açık'),
      ('IN_PROGRESS', 'Devam'),
      ('WAITING_PARTS', 'Parça Bekl.'),
      ('WAITING_CUSTOMER', 'Müşteri Bekl.'),
      ('RESOLVED', 'Çözüldü'),
      ('CLOSED', 'Kapalı'),
    ];

    return Container(
      height: 44,
      color: AppTheme.bgDark,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
        separatorBuilder: (_, __) => const SizedBox(width: 6),
        itemCount: filters.length,
        itemBuilder: (context, index) {
          final (value, label) = filters[index];
          final isSelected = current == value;
          return GestureDetector(
            onTap: () => ref.read(ticketStatusFilterProvider.notifier).state = value,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
              decoration: BoxDecoration(
                color: isSelected ? AppTheme.primary : AppTheme.cardDark,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(
                  color: isSelected ? AppTheme.primary : AppTheme.border,
                ),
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

class _TicketCard extends StatelessWidget {
  final ServiceTicket ticket;
  const _TicketCard({required this.ticket});

  @override
  Widget build(BuildContext context) {
    final status = ticket.statusEnum;
    final priority = ticket.priorityEnum;
    final remaining = ticket.slaRemaining;

    return KobCard(
      onTap: () => context.go('/tickets/${ticket.id}'),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              StatusBadge(
                label: priority.label,
                bgColor: priority.color.withOpacity(0.15),
                textColor: priority.color,
              ),
              const SizedBox(width: 8),
              StatusBadge(
                label: status.label,
                bgColor: status.bgColor,
                textColor: status.color,
              ),
              const Spacer(),
              Text(
                ticket.ticketNo,
                style: const TextStyle(
                  color: AppTheme.textSecondary,
                  fontSize: 11,
                  fontFamily: 'monospace',
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Text(
            ticket.subject,
            style: const TextStyle(
              color: AppTheme.textPrimary,
              fontSize: 14,
              fontWeight: FontWeight.w600,
            ),
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
          ),
          if (ticket.customerName != null) ...[
            const SizedBox(height: 4),
            Row(
              children: [
                const Icon(Icons.person_outline, size: 13, color: AppTheme.textSecondary),
                const SizedBox(width: 4),
                Text(
                  ticket.customerName!,
                  style: const TextStyle(color: AppTheme.textSecondary, fontSize: 12),
                ),
              ],
            ),
          ],
          if (remaining != null) ...[
            const SizedBox(height: 8),
            _SlaIndicator(remaining: remaining),
          ],
          if (ticket.assignedTechnicianName != null) ...[
            const SizedBox(height: 6),
            Row(
              children: [
                const Icon(Icons.engineering_rounded, size: 13, color: AppTheme.textSecondary),
                const SizedBox(width: 4),
                Text(
                  ticket.assignedTechnicianName!,
                  style: const TextStyle(color: AppTheme.textSecondary, fontSize: 11),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}

class _SlaIndicator extends StatelessWidget {
  final Duration remaining;
  const _SlaIndicator({required this.remaining});

  @override
  Widget build(BuildContext context) {
    final isOverdue = remaining.isNegative;
    final hours = remaining.abs().inHours;
    final mins = remaining.abs().inMinutes % 60;

    Color color;
    if (isOverdue) {
      color = AppTheme.danger;
    } else if (remaining.inHours < 2) {
      color = AppTheme.warning;
    } else {
      color = AppTheme.success;
    }

    return Row(
      children: [
        Icon(Icons.timer_outlined, size: 13, color: color),
        const SizedBox(width: 4),
        Text(
          isOverdue
              ? 'SLA geçti: ${hours}s ${mins}dk'
              : 'SLA: ${hours}s ${mins}dk kaldı',
          style: TextStyle(color: color, fontSize: 11, fontWeight: FontWeight.w500),
        ),
      ],
    );
  }
}
