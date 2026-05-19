import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:cached_network_image/cached_network_image.dart';
import '../../../app/theme.dart';
import '../../../shared/widgets/common_widgets.dart';
import '../../../core/auth/auth_provider.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final auth = ref.watch(authStateProvider);

    return Scaffold(
      backgroundColor: AppTheme.bgDark,
      appBar: AppBar(title: const Text('Profil')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          // Avatar
          Center(
            child: CircleAvatar(
              radius: 48,
              backgroundColor: AppTheme.primary.withOpacity(0.2),
              child: auth.picture != null
                  ? ClipOval(
                      child: CachedNetworkImage(
                        imageUrl: auth.picture!,
                        width: 96,
                        height: 96,
                        fit: BoxFit.cover,
                        placeholder: (_, __) =>
                            const CircularProgressIndicator(strokeWidth: 2),
                        errorWidget: (_, __, ___) =>
                            const Icon(Icons.person_rounded, size: 48, color: AppTheme.primary),
                      ),
                    )
                  : const Icon(Icons.person_rounded, size: 48, color: AppTheme.primary),
            ),
          ),
          const SizedBox(height: 14),
          Center(
            child: Text(
              auth.name ?? 'Kullanıcı',
              style: const TextStyle(
                  color: AppTheme.textPrimary,
                  fontSize: 20,
                  fontWeight: FontWeight.bold),
            ),
          ),
          if (auth.email != null)
            Center(
              child: Text(auth.email!,
                  style: const TextStyle(color: AppTheme.textSecondary, fontSize: 13)),
            ),
          const SizedBox(height: 24),
          // Info cards
          KobCard(
            child: Column(
              children: [
                _ProfileRow(Icons.badge_rounded, 'Rol', _roleLabel(auth.role)),
                if (auth.department != null)
                  _ProfileRow(Icons.business_rounded, 'Departman', auth.department!),
                if (auth.userId != null)
                  _ProfileRow(Icons.fingerprint_rounded, 'Kullanıcı ID', auth.userId!),
              ],
            ),
          ),
          const SizedBox(height: 24),
          // Logout
          SizedBox(
            width: double.infinity,
            height: 48,
            child: ElevatedButton.icon(
              onPressed: () => _confirmLogout(context, ref),
              icon: const Icon(Icons.logout_rounded),
              label: const Text('Çıkış Yap'),
              style: ElevatedButton.styleFrom(
                backgroundColor: AppTheme.dangerBg,
                foregroundColor: AppTheme.danger,
                side: const BorderSide(color: AppTheme.danger),
              ),
            ),
          ),
        ],
      ),
    );
  }

  String _roleLabel(String? role) {
    switch (role) {
      case 'TECHNICIAN': return 'Teknisyen';
      case 'DRIVER': return 'Sürücü';
      case 'MANAGER': return 'Yönetici';
      case 'ADMIN': return 'Sistem Yöneticisi';
      case 'MUHASEBE': return 'Muhasebe';
      default: return role ?? 'Kullanıcı';
    }
  }

  void _confirmLogout(BuildContext context, WidgetRef ref) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppTheme.cardDark,
        title: const Text('Çıkış Yap', style: TextStyle(color: AppTheme.textPrimary)),
        content: const Text('Çıkış yapmak istediğinizden emin misiniz?',
            style: TextStyle(color: AppTheme.textSecondary)),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx), child: const Text('İptal')),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(ctx);
              ref.read(authStateProvider.notifier).logout();
            },
            style: ElevatedButton.styleFrom(backgroundColor: AppTheme.danger),
            child: const Text('Çıkış Yap', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );
  }
}

class _ProfileRow extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  const _ProfileRow(this.icon, this.label, this.value);

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        children: [
          Icon(icon, size: 16, color: AppTheme.textSecondary),
          const SizedBox(width: 10),
          Text('$label:', style: const TextStyle(color: AppTheme.textSecondary, fontSize: 13)),
          const SizedBox(width: 8),
          Expanded(
            child: Text(value,
                style: const TextStyle(
                    color: AppTheme.textPrimary,
                    fontSize: 13,
                    fontWeight: FontWeight.w500)),
          ),
        ],
      ),
    );
  }
}
