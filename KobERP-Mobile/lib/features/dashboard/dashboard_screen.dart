import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import '../../app/theme.dart';
import '../../core/auth/auth_provider.dart';
import '../../shared/widgets/common_widgets.dart';
import 'dashboard_provider.dart';

class DashboardScreen extends ConsumerWidget {
  const DashboardScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authState = ref.watch(authStateProvider);
    final dashboardAsync = ref.watch(dashboardProvider);
    final openTicketsAsync = ref.watch(openTicketCountProvider);
    final pendingExpAsync = ref.watch(pendingExpenseCountProvider);
    final totalSalesAsync = ref.watch(totalSalesCountProvider);

    final currency = NumberFormat.currency(locale: 'tr_TR', symbol: '₺', decimalDigits: 0);
    final greeting = _greeting();
    final firstName = authState.name?.split(' ').first ?? 'Kullanıcı';

    return Scaffold(
      backgroundColor: AppTheme.bgDark,
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('$greeting, $firstName 👋',
                style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600)),
            Text(
              DateFormat('EEEE, d MMMM yyyy', 'tr_TR').format(DateTime.now()),
              style: const TextStyle(fontSize: 11, color: AppTheme.textSecondary),
            ),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.notifications_outlined, color: AppTheme.textSecondary),
            onPressed: () {},
          ),
          GestureDetector(
            onTap: () => context.go('/profile'),
            child: Container(
              margin: const EdgeInsets.only(right: 12),
              width: 34,
              height: 34,
              decoration: BoxDecoration(
                color: AppTheme.primary.withOpacity(0.2),
                shape: BoxShape.circle,
                border: Border.all(color: AppTheme.primary, width: 1.5),
              ),
              child: const Icon(Icons.person_rounded, color: AppTheme.primary, size: 18),
            ),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(dashboardProvider);
          ref.invalidate(openTicketCountProvider);
          ref.invalidate(pendingExpenseCountProvider);
          ref.invalidate(totalSalesCountProvider);
        },
        color: AppTheme.primary,
        backgroundColor: AppTheme.cardDark,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            // Summary cards row 1
            Row(
              children: [
                SummaryCard(
                  title: 'Açık Bilet',
                  value: openTicketsAsync.when(
                    data: (v) => '$v',
                    loading: () => '...',
                    error: (_, __) => '0',
                  ),
                  icon: Icons.build_circle_rounded,
                  iconColor: AppTheme.warning,
                  iconBg: AppTheme.warningBg,
                  onTap: () => context.go('/tickets'),
                ),
                const SizedBox(width: 10),
                SummaryCard(
                  title: 'Onay Bekliyor',
                  value: pendingExpAsync.when(
                    data: (v) => '$v',
                    loading: () => '...',
                    error: (_, __) => '0',
                  ),
                  icon: Icons.receipt_long_rounded,
                  iconColor: AppTheme.info,
                  iconBg: AppTheme.infoBg,
                  onTap: () => context.go('/expenses'),
                ),
              ],
            ),
            const SizedBox(height: 10),
            // Finance summary
            dashboardAsync.when(
              data: (data) => Column(
                children: [
                  Row(
                    children: [
                      SummaryCard(
                        title: 'Net Kâr',
                        value: currency.format(data.netProfit),
                        icon: Icons.trending_up_rounded,
                        iconColor: AppTheme.success,
                        iconBg: AppTheme.successBg,
                      ),
                      const SizedBox(width: 10),
                      SummaryCard(
                        title: 'Toplam Satış',
                        value: totalSalesAsync.when(
                          data: (v) => '$v',
                          loading: () => '...',
                          error: (_, __) => '0',
                        ),
                        icon: Icons.shopping_cart_rounded,
                        iconColor: AppTheme.primary,
                        iconBg: AppTheme.infoBg,
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  _FinanceSummaryCard(data: data, currency: currency),
                ],
              ),
              loading: () => Column(
                children: [
                  Row(children: [
                    Expanded(child: LoadingShimmer(height: 90)),
                    const SizedBox(width: 10),
                    Expanded(child: LoadingShimmer(height: 90)),
                  ]),
                  const SizedBox(height: 10),
                  const LoadingShimmer(height: 80),
                ],
              ),
              error: (e, _) => const SizedBox.shrink(),
            ),
            const SizedBox(height: 16),
            // Quick actions
            const SectionHeader(title: 'Hızlı İşlemler'),
            const SizedBox(height: 10),
            _QuickActions(),
            const SizedBox(height: 16),
            // Role-based info
            _RoleInfoBanner(role: authState.role),
          ],
        ),
      ),
    );
  }

  String _greeting() {
    final hour = DateTime.now().hour;
    if (hour < 12) return 'Günaydın';
    if (hour < 18) return 'İyi günler';
    return 'İyi akşamlar';
  }
}

class _FinanceSummaryCard extends StatelessWidget {
  final DashboardSummary data;
  final NumberFormat currency;

  const _FinanceSummaryCard({required this.data, required this.currency});

  @override
  Widget build(BuildContext context) {
    return KobCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Row(
            children: [
              Icon(Icons.account_balance_rounded, color: AppTheme.textSecondary, size: 16),
              SizedBox(width: 6),
              Text('Finansal Özet', style: TextStyle(color: AppTheme.textSecondary, fontSize: 12)),
            ],
          ),
          const Divider(height: 16, color: AppTheme.border),
          Row(
            children: [
              _FinItem(label: 'Gelir', value: currency.format(data.totalRevenue), color: AppTheme.success),
              _FinItem(label: 'Gider', value: currency.format(data.totalExpenses), color: AppTheme.danger),
              _FinItem(label: 'Kâr', value: currency.format(data.netProfit), color: AppTheme.primary),
            ],
          ),
        ],
      ),
    );
  }
}

class _FinItem extends StatelessWidget {
  final String label;
  final String value;
  final Color color;

  const _FinItem({required this.label, required this.value, required this.color});

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Column(
        children: [
          Text(value, style: TextStyle(color: color, fontWeight: FontWeight.bold, fontSize: 14)),
          const SizedBox(height: 2),
          Text(label, style: const TextStyle(color: AppTheme.textSecondary, fontSize: 11)),
        ],
      ),
    );
  }
}

class _QuickActions extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return GridView.count(
      crossAxisCount: 4,
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      crossAxisSpacing: 10,
      mainAxisSpacing: 10,
      children: [
        _QuickActionButton(
          icon: Icons.add_circle_rounded,
          label: 'Yeni Bilet',
          color: AppTheme.warning,
          onTap: () => context.go('/tickets/new'),
        ),
        _QuickActionButton(
          icon: Icons.add_card_rounded,
          label: 'Masraf',
          color: AppTheme.info,
          onTap: () => context.go('/expenses/new'),
        ),
        _QuickActionButton(
          icon: Icons.local_gas_station_rounded,
          label: 'Yakıt',
          color: AppTheme.success,
          onTap: () => context.go('/fleet'),
        ),
        _QuickActionButton(
          icon: Icons.qr_code_scanner_rounded,
          label: 'Barkod',
          color: AppTheme.primary,
          onTap: () => context.go('/stock'),
        ),
      ],
    );
  }
}

class _QuickActionButton extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;
  final VoidCallback onTap;

  const _QuickActionButton({
    required this.icon,
    required this.label,
    required this.color,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        decoration: BoxDecoration(
          color: AppTheme.cardDark,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: AppTheme.border),
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, color: color, size: 24),
            const SizedBox(height: 6),
            Text(label,
                style: const TextStyle(color: AppTheme.textSecondary, fontSize: 10),
                textAlign: TextAlign.center),
          ],
        ),
      ),
    );
  }
}

class _RoleInfoBanner extends StatelessWidget {
  final String role;

  const _RoleInfoBanner({required this.role});

  @override
  Widget build(BuildContext context) {
    String message;
    IconData icon;
    switch (role) {
      case 'TECHNICIAN':
        message = 'Teknisyen: Sahadan bilet açabilir, üstlenebilir ve güncelleyebilirsiniz.';
        icon = Icons.engineering_rounded;
        break;
      case 'DRIVER':
        message = 'Sürücü: Yakıt ve km kayıtlarınızı girebilirsiniz.';
        icon = Icons.drive_eta_rounded;
        break;
      case 'MANAGER':
        message = 'Yönetici: Masraf ve satın alma onaylarını bu ekrandan takip edebilirsiniz.';
        icon = Icons.manage_accounts_rounded;
        break;
      default:
        message = 'Sistemdeki güncel işlemlerinizi buradan takip edebilirsiniz.';
        icon = Icons.info_outline_rounded;
    }

    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppTheme.infoBg,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: AppTheme.info.withOpacity(0.3)),
      ),
      child: Row(
        children: [
          Icon(icon, color: AppTheme.info, size: 18),
          const SizedBox(width: 10),
          Expanded(
            child: Text(message, style: const TextStyle(color: AppTheme.info, fontSize: 12)),
          ),
        ],
      ),
    );
  }
}
