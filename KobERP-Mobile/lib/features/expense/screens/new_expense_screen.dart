import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';
import '../../../app/theme.dart';
import '../models/expense_model.dart';
import '../providers/expense_provider.dart';

class NewExpenseScreen extends ConsumerStatefulWidget {
  const NewExpenseScreen({super.key});

  @override
  ConsumerState<NewExpenseScreen> createState() => _NewExpenseScreenState();
}

class _NewExpenseScreenState extends ConsumerState<NewExpenseScreen> {
  final _formKey = GlobalKey<FormState>();
  final _titleCtrl = TextEditingController();
  final _descCtrl = TextEditingController();
  bool _isSubmitting = false;

  final List<_ItemEntry> _items = [];

  static const _categories = [
    'YEMEK', 'ULASIM', 'KONAKLAMA', 'YAKIT', 'OFIS', 'TEMSIL', 'DIGER'
  ];
  static const _catLabels = [
    'Yemek', 'Ulaşım', 'Konaklama', 'Yakıt', 'Ofis', 'Temsil', 'Diğer'
  ];

  @override
  void dispose() {
    _titleCtrl.dispose();
    _descCtrl.dispose();
    for (final item in _items) {
      item.amountCtrl.dispose();
      item.descCtrl.dispose();
    }
    super.dispose();
  }

  void _addItem() {
    setState(() => _items.add(_ItemEntry()));
  }

  void _removeItem(int index) {
    setState(() {
      _items[index].amountCtrl.dispose();
      _items[index].descCtrl.dispose();
      _items.removeAt(index);
    });
  }

  double get _totalAmount => _items.fold(
      0, (sum, item) => sum + (double.tryParse(item.amountCtrl.text) ?? 0));

  Future<void> _pickReceipt(int index) async {
    final picker = ImagePicker();
    final xfile = await picker.pickImage(source: ImageSource.gallery, imageQuality: 80);
    if (xfile != null) {
      setState(() => _items[index].receiptPath = xfile.path);
    }
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    if (_items.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('En az bir masraf kalemi ekleyin')),
      );
      return;
    }
    setState(() => _isSubmitting = true);
    try {
      final repo = ref.read(expenseRepositoryProvider);
      await repo.createReport({
        'title': _titleCtrl.text.trim(),
        'description': _descCtrl.text.trim().isEmpty ? null : _descCtrl.text.trim(),
        'currency': 'TRY',
        'items': _items
            .map((item) => ExpenseItem(
                  category: item.category,
                  description: item.descCtrl.text.trim(),
                  amount: double.tryParse(item.amountCtrl.text) ?? 0,
                ).toJson())
            .toList(),
      });
      ref.invalidate(expenseListProvider);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
              content: Text('Masraf raporu oluşturuldu'),
              backgroundColor: AppTheme.successBg),
        );
        context.go('/expenses');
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

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.bgDark,
      appBar: AppBar(title: const Text('Yeni Masraf Raporu')),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            TextFormField(
              controller: _titleCtrl,
              decoration: const InputDecoration(
                labelText: 'Rapor Başlığı *',
                prefixIcon: Icon(Icons.receipt_rounded, size: 18),
              ),
              style: const TextStyle(color: AppTheme.textPrimary),
              validator: (v) => (v == null || v.trim().isEmpty) ? 'Zorunlu alan' : null,
            ),
            const SizedBox(height: 10),
            TextFormField(
              controller: _descCtrl,
              maxLines: 2,
              decoration: const InputDecoration(labelText: 'Açıklama'),
              style: const TextStyle(color: AppTheme.textPrimary),
            ),
            const SizedBox(height: 20),
            Row(
              children: [
                const Text('Masraf Kalemleri',
                    style: TextStyle(
                        color: AppTheme.textSecondary,
                        fontWeight: FontWeight.w600,
                        fontSize: 12)),
                const Spacer(),
                TextButton.icon(
                  onPressed: _addItem,
                  icon: const Icon(Icons.add, size: 16),
                  label: const Text('Ekle', style: TextStyle(fontSize: 12)),
                ),
              ],
            ),
            ..._items.asMap().entries.map((entry) => _ItemCard(
                  entry: entry.value,
                  index: entry.key,
                  categories: _categories,
                  catLabels: _catLabels,
                  onRemove: () => _removeItem(entry.key),
                  onPickReceipt: () => _pickReceipt(entry.key),
                  onChanged: () => setState(() {}),
                )),
            if (_items.isNotEmpty) ...[
              const SizedBox(height: 12),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: AppTheme.cardDark,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: AppTheme.border),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text('Toplam', style: TextStyle(color: AppTheme.textSecondary)),
                    Text(
                      '${_totalAmount.toStringAsFixed(2)} TRY',
                      style: const TextStyle(
                          color: AppTheme.primary,
                          fontWeight: FontWeight.bold,
                          fontSize: 16),
                    ),
                  ],
                ),
              ),
            ],
            const SizedBox(height: 24),
            SizedBox(
              height: 48,
              child: ElevatedButton.icon(
                onPressed: _isSubmitting ? null : _submit,
                icon: _isSubmitting
                    ? const SizedBox(
                        width: 16,
                        height: 16,
                        child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                    : const Icon(Icons.save_rounded),
                label: Text(_isSubmitting ? 'Kaydediliyor...' : 'Raporu Oluştur'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ItemEntry {
  String category = 'YEMEK';
  final TextEditingController descCtrl = TextEditingController();
  final TextEditingController amountCtrl = TextEditingController();
  String? receiptPath;
}

class _ItemCard extends StatelessWidget {
  final _ItemEntry entry;
  final int index;
  final List<String> categories;
  final List<String> catLabels;
  final VoidCallback onRemove;
  final VoidCallback onPickReceipt;
  final VoidCallback onChanged;

  const _ItemCard({
    required this.entry,
    required this.index,
    required this.categories,
    required this.catLabels,
    required this.onRemove,
    required this.onPickReceipt,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppTheme.cardDark,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: AppTheme.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Text('Kalem ${index + 1}',
                  style: const TextStyle(
                      color: AppTheme.textSecondary, fontSize: 11, fontWeight: FontWeight.w600)),
              const Spacer(),
              GestureDetector(
                  onTap: onRemove,
                  child: const Icon(Icons.close, color: AppTheme.danger, size: 18)),
            ],
          ),
          const SizedBox(height: 8),
          DropdownButtonFormField<String>(
            value: entry.category,
            decoration: const InputDecoration(labelText: 'Kategori', isDense: true),
            dropdownColor: AppTheme.cardDark2,
            style: const TextStyle(color: AppTheme.textPrimary, fontSize: 13),
            items: List.generate(
                categories.length,
                (i) => DropdownMenuItem(
                    value: categories[i], child: Text(catLabels[i]))),
            onChanged: (v) {
              if (v != null) {
                entry.category = v;
                onChanged();
              }
            },
          ),
          const SizedBox(height: 8),
          TextFormField(
            controller: entry.descCtrl,
            decoration: const InputDecoration(labelText: 'Açıklama', isDense: true),
            style: const TextStyle(color: AppTheme.textPrimary, fontSize: 13),
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: TextFormField(
                  controller: entry.amountCtrl,
                  keyboardType: TextInputType.number,
                  decoration: const InputDecoration(labelText: 'Tutar (TRY)', isDense: true),
                  style: const TextStyle(color: AppTheme.textPrimary, fontSize: 13),
                  onChanged: (_) => onChanged(),
                  validator: (v) {
                    if (v == null || v.isEmpty) return 'Zorunlu';
                    if (double.tryParse(v) == null) return 'Sayı girin';
                    return null;
                  },
                ),
              ),
              const SizedBox(width: 8),
              GestureDetector(
                onTap: onPickReceipt,
                child: Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: entry.receiptPath != null
                        ? AppTheme.successBg
                        : AppTheme.cardDark2,
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: AppTheme.border),
                  ),
                  child: Icon(
                    Icons.attach_file_rounded,
                    size: 18,
                    color: entry.receiptPath != null ? AppTheme.success : AppTheme.textSecondary,
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
