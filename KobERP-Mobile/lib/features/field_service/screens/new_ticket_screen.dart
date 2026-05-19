import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import '../../../app/theme.dart';
import '../providers/ticket_provider.dart';

class NewTicketScreen extends ConsumerStatefulWidget {
  const NewTicketScreen({super.key});

  @override
  ConsumerState<NewTicketScreen> createState() => _NewTicketScreenState();
}

class _NewTicketScreenState extends ConsumerState<NewTicketScreen> {
  final _formKey = GlobalKey<FormState>();
  final _customerNameCtrl = TextEditingController();
  final _customerPhoneCtrl = TextEditingController();
  final _customerEmailCtrl = TextEditingController();
  final _subjectCtrl = TextEditingController();
  final _descriptionCtrl = TextEditingController();
  final _serialNoCtrl = TextEditingController();

  String _category = 'ARIZA';
  String _priority = 'MEDIUM';
  bool _isSubmitting = false;

  static const _categories = ['ARIZA', 'BAKIM', 'GARANTI', 'BILGI', 'SIKAYET'];
  static const _catLabels = ['Arıza', 'Bakım', 'Garanti', 'Bilgi', 'Şikayet'];
  static const _priorities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
  static const _priorityLabels = ['Düşük', 'Orta', 'Yüksek', 'Kritik'];

  @override
  void dispose() {
    _customerNameCtrl.dispose();
    _customerPhoneCtrl.dispose();
    _customerEmailCtrl.dispose();
    _subjectCtrl.dispose();
    _descriptionCtrl.dispose();
    _serialNoCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _isSubmitting = true);

    try {
      final repo = ref.read(ticketRepositoryProvider);
      await repo.createTicket({
        'customerName': _customerNameCtrl.text.trim(),
        'customerPhone': _customerPhoneCtrl.text.trim().isEmpty ? null : _customerPhoneCtrl.text.trim(),
        'customerEmail': _customerEmailCtrl.text.trim().isEmpty ? null : _customerEmailCtrl.text.trim(),
        'subject': _subjectCtrl.text.trim(),
        'description': _descriptionCtrl.text.trim().isEmpty ? null : _descriptionCtrl.text.trim(),
        'serialNumber': _serialNoCtrl.text.trim().isEmpty ? null : _serialNoCtrl.text.trim(),
        'category': _category,
        'priority': _priority,
        'channel': 'FIELD',
      });

      ref.invalidate(ticketListProvider);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
              content: Text('Bilet oluşturuldu'), backgroundColor: AppTheme.successBg),
        );
        context.go('/tickets');
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Hata: $e'), backgroundColor: AppTheme.dangerBg),
        );
      }
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  Future<void> _scanBarcode() async {
    final result = await showModalBottomSheet<String>(
      context: context,
      backgroundColor: AppTheme.bgDark,
      builder: (ctx) => _BarcodeScanSheet(),
    );
    if (result != null && result.isNotEmpty) {
      _serialNoCtrl.text = result;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.bgDark,
      appBar: AppBar(title: const Text('Yeni Servis Talebi')),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            _sectionLabel('Müşteri Bilgileri'),
            _field(
              controller: _customerNameCtrl,
              label: 'Müşteri Adı *',
              icon: Icons.person_rounded,
              validator: (v) => (v == null || v.trim().isEmpty) ? 'Zorunlu alan' : null,
            ),
            const SizedBox(height: 10),
            _field(
              controller: _customerPhoneCtrl,
              label: 'Telefon',
              icon: Icons.phone_rounded,
              keyboardType: TextInputType.phone,
            ),
            const SizedBox(height: 10),
            _field(
              controller: _customerEmailCtrl,
              label: 'E-posta',
              icon: Icons.email_rounded,
              keyboardType: TextInputType.emailAddress,
            ),
            const SizedBox(height: 16),
            _sectionLabel('Talep Bilgileri'),
            _field(
              controller: _subjectCtrl,
              label: 'Konu *',
              icon: Icons.subject_rounded,
              validator: (v) => (v == null || v.trim().isEmpty) ? 'Zorunlu alan' : null,
            ),
            const SizedBox(height: 10),
            TextFormField(
              controller: _descriptionCtrl,
              maxLines: 3,
              decoration: const InputDecoration(
                labelText: 'Açıklama',
                alignLabelWithHint: true,
              ),
              style: const TextStyle(color: AppTheme.textPrimary),
            ),
            const SizedBox(height: 10),
            // Category & Priority
            Row(
              children: [
                Expanded(
                  child: _LabeledDropdown(
                    label: 'Kategori',
                    value: _category,
                    items: List.generate(
                        _categories.length, (i) => (_categories[i], _catLabels[i])),
                    onChanged: (v) => setState(() => _category = v!),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: _LabeledDropdown(
                    label: 'Öncelik',
                    value: _priority,
                    items: List.generate(
                        _priorities.length, (i) => (_priorities[i], _priorityLabels[i])),
                    onChanged: (v) => setState(() => _priority = v!),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            // Serial number with scan
            Row(
              children: [
                Expanded(
                  child: _field(
                    controller: _serialNoCtrl,
                    label: 'Cihaz Seri No',
                    icon: Icons.devices_rounded,
                  ),
                ),
                const SizedBox(width: 8),
                GestureDetector(
                  onTap: _scanBarcode,
                  child: Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: AppTheme.cardDark2,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: AppTheme.border),
                    ),
                    child: const Icon(Icons.qr_code_scanner_rounded, color: AppTheme.primary),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 24),
            SizedBox(
              width: double.infinity,
              height: 48,
              child: ElevatedButton.icon(
                onPressed: _isSubmitting ? null : _submit,
                icon: _isSubmitting
                    ? const SizedBox(
                        width: 16,
                        height: 16,
                        child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                    : const Icon(Icons.check_circle_rounded),
                label: Text(_isSubmitting ? 'Oluşturuluyor...' : 'Talebi Oluştur'),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _sectionLabel(String text) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Text(
        text,
        style: const TextStyle(
            color: AppTheme.textSecondary, fontSize: 11, fontWeight: FontWeight.w600),
      ),
    );
  }

  Widget _field({
    required TextEditingController controller,
    required String label,
    required IconData icon,
    TextInputType? keyboardType,
    String? Function(String?)? validator,
  }) {
    return TextFormField(
      controller: controller,
      keyboardType: keyboardType,
      validator: validator,
      decoration: InputDecoration(
        labelText: label,
        prefixIcon: Icon(icon, size: 18, color: AppTheme.textSecondary),
      ),
      style: const TextStyle(color: AppTheme.textPrimary),
    );
  }
}

class _LabeledDropdown extends StatelessWidget {
  final String label;
  final String value;
  final List<(String, String)> items;
  final ValueChanged<String?> onChanged;

  const _LabeledDropdown({
    required this.label,
    required this.value,
    required this.items,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    return DropdownButtonFormField<String>(
      value: value,
      decoration: InputDecoration(labelText: label),
      dropdownColor: AppTheme.cardDark,
      style: const TextStyle(color: AppTheme.textPrimary),
      items: items
          .map((item) => DropdownMenuItem(value: item.$1, child: Text(item.$2)))
          .toList(),
      onChanged: onChanged,
    );
  }
}

class _BarcodeScanSheet extends StatefulWidget {
  @override
  State<_BarcodeScanSheet> createState() => _BarcodeScanSheetState();
}

class _BarcodeScanSheetState extends State<_BarcodeScanSheet> {
  MobileScannerController controller = MobileScannerController();
  bool _scanned = false;

  @override
  void dispose() {
    controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 320,
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(12),
            child: Row(
              children: [
                const Text('Barkod / QR Tara',
                    style: TextStyle(color: AppTheme.textPrimary, fontWeight: FontWeight.w600)),
                const Spacer(),
                IconButton(
                  icon: const Icon(Icons.close, color: AppTheme.textSecondary),
                  onPressed: () => Navigator.pop(context),
                ),
              ],
            ),
          ),
          Expanded(
            child: ClipRRect(
              borderRadius: BorderRadius.circular(12),
              child: MobileScanner(
                controller: controller,
                onDetect: (capture) {
                  if (_scanned) return;
                  final barcode = capture.barcodes.firstOrNull;
                  if (barcode?.rawValue != null) {
                    _scanned = true;
                    Navigator.pop(context, barcode!.rawValue);
                  }
                },
              ),
            ),
          ),
          const SizedBox(height: 12),
        ],
      ),
    );
  }
}
