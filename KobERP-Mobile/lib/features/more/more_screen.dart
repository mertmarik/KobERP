import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../../app/theme.dart';

class MoreScreen extends StatelessWidget {
  const MoreScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final modules = [
      _ModuleItem(
        icon: Icons.shopping_cart_rounded,
        label: 'Satın Alma',
        color: const Color(0xFF818CF8),
        bgColor: const Color(0xFF1E1B4B),
        route: '/purchase',
      ),
      _ModuleItem(
        icon: Icons.precision_manufacturing_rounded,
        label: 'Üretim',
        color: const Color(0xFFFBBF24),
        bgColor: const Color(0xFF422006),
        route: '/production',
      ),
      _ModuleItem(
        icon: Icons.folder_open_rounded,
        label: 'Projeler',
        color: const Color(0xFF34D399),
        bgColor: const Color(0xFF064E3B),
        route: '/projects',
      ),
      _ModuleItem(
        icon: Icons.verified_rounded,
        label: 'Kalite',
        color: const Color(0xFF38BDF8),
        bgColor: const Color(0xFF0C4A6E),
        route: '/quality',
      ),
      _ModuleItem(
        icon: Icons.smart_toy_rounded,
        label: 'AI Asistan',
        color: const Color(0xFFA78BFA),
        bgColor: const Color(0xFF2E1065),
        route: '/chatbot',
      ),
      _ModuleItem(
        icon: Icons.person_rounded,
        label: 'Profil',
        color: const Color(0xFF94A3B8),
        bgColor: AppTheme.cardDark2,
        route: '/profile',
      ),
    ];

    return Scaffold(
      backgroundColor: AppTheme.bgDark,
      appBar: AppBar(title: const Text('Daha Fazla')),
      body: GridView.builder(
        padding: const EdgeInsets.all(16),
        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
          crossAxisCount: 2,
          crossAxisSpacing: 12,
          mainAxisSpacing: 12,
          childAspectRatio: 1.3,
        ),
        itemCount: modules.length,
        itemBuilder: (context, index) {
          final module = modules[index];
          return _ModuleCard(module: module);
        },
      ),
    );
  }
}

class _ModuleItem {
  final IconData icon;
  final String label;
  final Color color;
  final Color bgColor;
  final String route;
  const _ModuleItem({
    required this.icon,
    required this.label,
    required this.color,
    required this.bgColor,
    required this.route,
  });
}

class _ModuleCard extends StatelessWidget {
  final _ModuleItem module;
  const _ModuleCard({required this.module});

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: () => context.go(module.route),
      child: Container(
        decoration: BoxDecoration(
          color: AppTheme.cardDark,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: AppTheme.border),
        ),
        child: InkWell(
          borderRadius: BorderRadius.circular(14),
          onTap: () => context.go(module.route),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: module.bgColor,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Icon(module.icon, color: module.color, size: 26),
              ),
              const SizedBox(height: 10),
              Text(
                module.label,
                style: const TextStyle(
                    color: AppTheme.textPrimary,
                    fontWeight: FontWeight.w600,
                    fontSize: 13),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
