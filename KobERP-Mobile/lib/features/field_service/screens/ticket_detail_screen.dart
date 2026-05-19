import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../../app/theme.dart';
import '../../../shared/widgets/common_widgets.dart';
import '../models/ticket_model.dart';
import '../providers/ticket_provider.dart';

class TicketDetailScreen extends ConsumerStatefulWidget {
  final int ticketId;
  const TicketDetailScreen({super.key, required this.ticketId});

  @override
  ConsumerState<TicketDetailScreen> createState() => _TicketDetailScreenState();
}

class _TicketDetailScreenState extends ConsumerState<TicketDetailScreen> {
  final _commentController = TextEditingController();
  bool _isSending = false;
  bool _isUpdating = false;

  @override
  void dispose() {
    _commentController.dispose();
    super.dispose();
  }

  Future<void> _updateStatus(String newStatus) async {
    setState(() => _isUpdating = true);
    try {
      await ref.read(ticketRepositoryProvider).updateStatus(widget.ticketId, newStatus);
      ref.invalidate(ticketDetailProvider(widget.ticketId));
      _showSnack('Durum güncellendi: $newStatus', success: true);
    } catch (e) {
      _showSnack('Hata: $e', success: false);
    } finally {
      if (mounted) setState(() => _isUpdating = false);
    }
  }

  Future<void> _assignSelf() async {
    setState(() => _isUpdating = true);
    try {
      await ref.read(ticketRepositoryProvider).assignTechnician(widget.ticketId);
      ref.invalidate(ticketDetailProvider(widget.ticketId));
      _showSnack('Bilet size atandı', success: true);
    } catch (e) {
      _showSnack('Hata: $e', success: false);
    } finally {
      if (mounted) setState(() => _isUpdating = false);
    }
  }

  Future<void> _addComment() async {
    final text = _commentController.text.trim();
    if (text.isEmpty) return;
    setState(() => _isSending = true);
    try {
      await ref.read(ticketRepositoryProvider).addComment(widget.ticketId, text);
      _commentController.clear();
      ref.invalidate(ticketCommentsProvider(widget.ticketId));
    } catch (e) {
      _showSnack('Yorum gönderilemedi: $e', success: false);
    } finally {
      if (mounted) setState(() => _isSending = false);
    }
  }

  void _showSnack(String msg, {required bool success}) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(msg),
        backgroundColor: success ? AppTheme.successBg : AppTheme.dangerBg,
      ),
    );
  }

  Future<void> _callCustomer(String phone) async {
    final uri = Uri(scheme: 'tel', path: phone);
    if (await canLaunchUrl(uri)) launchUrl(uri);
  }

  @override
  Widget build(BuildContext context) {
    final ticketAsync = ref.watch(ticketDetailProvider(widget.ticketId));
    final commentsAsync = ref.watch(ticketCommentsProvider(widget.ticketId));

    return Scaffold(
      backgroundColor: AppTheme.bgDark,
      appBar: AppBar(
        title: ticketAsync.maybeWhen(
          data: (t) => Text(t.ticketNo, style: const TextStyle(fontFamily: 'monospace')),
          orElse: () => const Text('Bilet Detayı'),
        ),
        actions: [
          if (_isUpdating)
            const Padding(
              padding: EdgeInsets.all(14),
              child: SizedBox(
                  width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2)),
            ),
        ],
      ),
      body: ticketAsync.when(
        data: (ticket) => _buildBody(ticket, commentsAsync),
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => ErrorRetry(
          message: 'Bilet yüklenemedi',
          onRetry: () => ref.invalidate(ticketDetailProvider(widget.ticketId)),
        ),
      ),
    );
  }

  Widget _buildBody(ServiceTicket ticket, AsyncValue<List<TicketComment>> commentsAsync) {
    return Column(
      children: [
        Expanded(
          child: ListView(
            padding: const EdgeInsets.all(14),
            children: [
              // Status + priority row
              Row(
                children: [
                  StatusBadge(
                    label: ticket.priorityEnum.label,
                    bgColor: ticket.priorityEnum.color.withOpacity(0.15),
                    textColor: ticket.priorityEnum.color,
                  ),
                  const SizedBox(width: 8),
                  StatusBadge(
                    label: ticket.statusEnum.label,
                    bgColor: ticket.statusEnum.bgColor,
                    textColor: ticket.statusEnum.color,
                  ),
                  const SizedBox(width: 8),
                  StatusBadge(
                    label: ticket.categoryEnum.label,
                    bgColor: AppTheme.cardDark2,
                    textColor: AppTheme.textSecondary,
                  ),
                ],
              ),
              const SizedBox(height: 12),
              // Subject
              Text(
                ticket.subject,
                style: const TextStyle(
                    color: AppTheme.textPrimary, fontSize: 18, fontWeight: FontWeight.bold),
              ),
              if (ticket.description != null) ...[
                const SizedBox(height: 8),
                Text(ticket.description!,
                    style: const TextStyle(color: AppTheme.textSecondary, fontSize: 13)),
              ],
              if (ticket.aiClassification != null) ...[
                const SizedBox(height: 8),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                  decoration: BoxDecoration(
                    color: AppTheme.infoBg,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.auto_awesome, color: AppTheme.info, size: 14),
                      const SizedBox(width: 6),
                      Expanded(
                        child: Text(
                          'AI: ${ticket.aiClassification}',
                          style: const TextStyle(color: AppTheme.info, fontSize: 12),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
              const SizedBox(height: 14),
              // Customer info
              if (ticket.customerName != null) ...[
                const SectionHeader(title: 'Müşteri Bilgileri'),
                const SizedBox(height: 8),
                KobCard(
                  child: Column(
                    children: [
                      _InfoRow(Icons.person_rounded, 'Ad', ticket.customerName!),
                      if (ticket.customerPhone != null)
                        _InfoRow(
                          Icons.phone_rounded,
                          'Telefon',
                          ticket.customerPhone!,
                          onTap: () => _callCustomer(ticket.customerPhone!),
                          trailing: const Icon(Icons.call, color: AppTheme.success, size: 16),
                        ),
                      if (ticket.customerEmail != null)
                        _InfoRow(Icons.email_rounded, 'E-posta', ticket.customerEmail!),
                      if (ticket.serialNumber != null)
                        _InfoRow(Icons.devices_rounded, 'Seri No', ticket.serialNumber!),
                    ],
                  ),
                ),
              ],
              // SLA
              if (ticket.slaRemaining != null) ...[
                const SizedBox(height: 8),
                _SlaCard(remaining: ticket.slaRemaining!),
              ],
              const SizedBox(height: 14),
              // Assigned technician
              KobCard(
                child: Row(
                  children: [
                    const Icon(Icons.engineering_rounded, color: AppTheme.textSecondary, size: 18),
                    const SizedBox(width: 10),
                    Expanded(
                      child: ticket.assignedTechnicianName != null
                          ? Text(ticket.assignedTechnicianName!,
                              style: const TextStyle(color: AppTheme.textPrimary))
                          : const Text('Henüz atanmadı',
                              style: TextStyle(color: AppTheme.textSecondary)),
                    ),
                    if (ticket.assignedTechnicianName == null)
                      TextButton(onPressed: _assignSelf, child: const Text('Üstlen')),
                  ],
                ),
              ),
              const SizedBox(height: 14),
              // Comments
              SectionHeader(
                title: 'Notlar & Yorumlar',
                actionLabel: commentsAsync.maybeWhen(
                  data: (c) => '${c.length} yorum',
                  orElse: () => null,
                ),
              ),
              const SizedBox(height: 8),
              commentsAsync.when(
                data: (comments) => comments.isEmpty
                    ? const Padding(
                        padding: EdgeInsets.symmetric(vertical: 8),
                        child: Text('Henüz yorum yok.',
                            style: TextStyle(color: AppTheme.textSecondary, fontSize: 13)),
                      )
                    : Column(
                        children: comments
                            .map((c) => _CommentCard(comment: c))
                            .toList(),
                      ),
                loading: () => const LoadingShimmer(height: 60),
                error: (_, __) => const SizedBox.shrink(),
              ),
              const SizedBox(height: 80),
            ],
          ),
        ),
        // Action bar
        _ActionBar(ticket: ticket, onUpdateStatus: _updateStatus, onAssignSelf: _assignSelf),
        // Comment input
        _CommentInput(
          controller: _commentController,
          isSending: _isSending,
          onSend: _addComment,
        ),
      ],
    );
  }
}

class _InfoRow extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  final VoidCallback? onTap;
  final Widget? trailing;

  const _InfoRow(this.icon, this.label, this.value, {this.onTap, this.trailing});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 5),
      child: Row(
        children: [
          Icon(icon, size: 14, color: AppTheme.textSecondary),
          const SizedBox(width: 8),
          Text('$label: ', style: const TextStyle(color: AppTheme.textSecondary, fontSize: 12)),
          Expanded(
            child: GestureDetector(
              onTap: onTap,
              child: Text(
                value,
                style: TextStyle(
                  color: onTap != null ? AppTheme.primary : AppTheme.textPrimary,
                  fontSize: 13,
                  decoration: onTap != null ? TextDecoration.underline : null,
                ),
              ),
            ),
          ),
          if (trailing != null) trailing!,
        ],
      ),
    );
  }
}

class _SlaCard extends StatelessWidget {
  final Duration remaining;
  const _SlaCard({required this.remaining});

  @override
  Widget build(BuildContext context) {
    final isOverdue = remaining.isNegative;
    final hours = remaining.abs().inHours;
    final mins = remaining.abs().inMinutes % 60;
    Color color = isOverdue
        ? AppTheme.danger
        : remaining.inHours < 2
            ? AppTheme.warning
            : AppTheme.success;
    Color bgColor = isOverdue
        ? AppTheme.dangerBg
        : remaining.inHours < 2
            ? AppTheme.warningBg
            : AppTheme.successBg;

    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: bgColor,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: color.withOpacity(0.3)),
      ),
      child: Row(
        children: [
          Icon(Icons.timer_rounded, color: color, size: 18),
          const SizedBox(width: 10),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('SLA', style: TextStyle(color: color, fontSize: 11, fontWeight: FontWeight.bold)),
              Text(
                isOverdue
                    ? '⚠ Süre aşıldı: ${hours}s ${mins}dk'
                    : '${hours}s ${mins}dk kaldı',
                style: TextStyle(color: color, fontSize: 13, fontWeight: FontWeight.w600),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _CommentCard extends StatelessWidget {
  final TicketComment comment;
  const _CommentCard({required this.comment});

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: AppTheme.cardDark2,
        borderRadius: BorderRadius.circular(8),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Text(comment.author,
                  style: const TextStyle(
                      color: AppTheme.primary, fontSize: 12, fontWeight: FontWeight.w600)),
              const Spacer(),
              Text(_formatDate(comment.createdAt),
                  style: const TextStyle(color: AppTheme.textSecondary, fontSize: 10)),
            ],
          ),
          const SizedBox(height: 4),
          Text(comment.content, style: const TextStyle(color: AppTheme.textPrimary, fontSize: 13)),
        ],
      ),
    );
  }

  String _formatDate(String raw) {
    try {
      final dt = DateTime.parse(raw);
      return '${dt.day.toString().padLeft(2, '0')}.${dt.month.toString().padLeft(2, '0')} ${dt.hour.toString().padLeft(2, '0')}:${dt.minute.toString().padLeft(2, '0')}';
    } catch (_) {
      return raw;
    }
  }
}

class _ActionBar extends StatelessWidget {
  final ServiceTicket ticket;
  final Future<void> Function(String) onUpdateStatus;
  final Future<void> Function() onAssignSelf;

  const _ActionBar({
    required this.ticket,
    required this.onUpdateStatus,
    required this.onAssignSelf,
  });

  @override
  Widget build(BuildContext context) {
    final status = ticket.statusEnum;
    List<Widget> actions = [];

    if (status == TicketStatus.OPEN && ticket.assignedTechnicianId == null) {
      actions.add(_ActionBtn(
        label: 'Üstlen',
        icon: Icons.engineering_rounded,
        color: AppTheme.primary,
        onPressed: () => onAssignSelf(),
      ));
    }
    if (status == TicketStatus.IN_PROGRESS) {
      actions.addAll([
        _ActionBtn(
          label: 'Parça Bekl.',
          icon: Icons.inventory_2_rounded,
          color: AppTheme.warning,
          onPressed: () => onUpdateStatus('WAITING_PARTS'),
        ),
        _ActionBtn(
          label: 'Müşteri Bekl.',
          icon: Icons.person_pin_rounded,
          color: const Color(0xFFA78BFA),
          onPressed: () => onUpdateStatus('WAITING_CUSTOMER'),
        ),
        _ActionBtn(
          label: 'Çözüldü',
          icon: Icons.check_circle_rounded,
          color: AppTheme.success,
          onPressed: () => _confirmResolve(context),
        ),
      ]);
    }
    if (status == TicketStatus.WAITING_PARTS || status == TicketStatus.WAITING_CUSTOMER) {
      actions.addAll([
        _ActionBtn(
          label: 'Devam Et',
          icon: Icons.play_arrow_rounded,
          color: AppTheme.info,
          onPressed: () => onUpdateStatus('IN_PROGRESS'),
        ),
        _ActionBtn(
          label: 'Çözüldü',
          icon: Icons.check_circle_rounded,
          color: AppTheme.success,
          onPressed: () => _confirmResolve(context),
        ),
      ]);
    }
    if (status == TicketStatus.RESOLVED) {
      actions.add(_ActionBtn(
        label: 'Kapat',
        icon: Icons.lock_rounded,
        color: AppTheme.textSecondary,
        onPressed: () => onUpdateStatus('CLOSED'),
      ));
    }

    if (actions.isEmpty) return const SizedBox.shrink();

    return Container(
      padding: const EdgeInsets.fromLTRB(14, 10, 14, 8),
      decoration: const BoxDecoration(
        color: AppTheme.cardDark,
        border: Border(top: BorderSide(color: AppTheme.border)),
      ),
      child: Row(
        children: actions
            .map((a) => Expanded(child: Padding(padding: const EdgeInsets.symmetric(horizontal: 3), child: a)))
            .toList(),
      ),
    );
  }

  void _confirmResolve(BuildContext context) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppTheme.cardDark,
        title: const Text('Çözüldü Olarak İşaretle',
            style: TextStyle(color: AppTheme.textPrimary)),
        content: const Text('Bu bileti çözüldü olarak işaretlemek istiyor musunuz?',
            style: TextStyle(color: AppTheme.textSecondary)),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('İptal')),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(ctx);
              onUpdateStatus('RESOLVED');
            },
            style: ElevatedButton.styleFrom(backgroundColor: AppTheme.success),
            child: const Text('Evet, Çözüldü'),
          ),
        ],
      ),
    );
  }
}

class _ActionBtn extends StatelessWidget {
  final String label;
  final IconData icon;
  final Color color;
  final VoidCallback onPressed;

  const _ActionBtn({
    required this.label,
    required this.icon,
    required this.color,
    required this.onPressed,
  });

  @override
  Widget build(BuildContext context) {
    return ElevatedButton.icon(
      onPressed: onPressed,
      icon: Icon(icon, size: 16),
      label: Text(label, style: const TextStyle(fontSize: 12)),
      style: ElevatedButton.styleFrom(
        backgroundColor: color.withOpacity(0.15),
        foregroundColor: color,
        side: BorderSide(color: color.withOpacity(0.5)),
        padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 8),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
      ),
    );
  }
}

class _CommentInput extends StatelessWidget {
  final TextEditingController controller;
  final bool isSending;
  final VoidCallback onSend;

  const _CommentInput({
    required this.controller,
    required this.isSending,
    required this.onSend,
  });

  @override
  Widget build(BuildContext context) {
    final insets = MediaQuery.of(context).viewInsets;
    return Padding(
      padding: EdgeInsets.fromLTRB(14, 6, 14, 14 + insets.bottom),
      child: Row(
        children: [
          Expanded(
            child: TextField(
              controller: controller,
              decoration: const InputDecoration(
                hintText: 'Not veya yorum ekle...',
                isDense: true,
                contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              ),
              style: const TextStyle(color: AppTheme.textPrimary, fontSize: 13),
            ),
          ),
          const SizedBox(width: 8),
          GestureDetector(
            onTap: isSending ? null : onSend,
            child: Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: AppTheme.primary,
                borderRadius: BorderRadius.circular(10),
              ),
              child: isSending
                  ? const SizedBox(
                      width: 16, height: 16,
                      child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                  : const Icon(Icons.send_rounded, color: Colors.white, size: 18),
            ),
          ),
        ],
      ),
    );
  }
}
