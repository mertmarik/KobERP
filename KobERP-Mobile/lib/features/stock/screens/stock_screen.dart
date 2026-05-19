import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'package:dio/dio.dart';
import '../../../app/theme.dart';
import '../../../core/network/dio_client.dart';
import '../../../shared/widgets/common_widgets.dart';

// Model
class StockItem {
  final int? id;
  final String name;
  final String? code;
  final String? category;
  final double? quantity;
  final String? unit;
  final double? minStock;
  final String? location;
  final String? barcode;

  StockItem({
    this.id,
    required this.name,
    this.code,
    this.category,
    this.quantity,
    this.unit,
    this.minStock,
    this.location,
    this.barcode,
  });

  factory StockItem.fromJson(Map<String, dynamic> json) {
    return StockItem(
      id: json['id'] as int?,
      name: json['name'] as String? ?? '',
      code: json['code'] as String?,
      category: json['category'] as String?,
      quantity: (json['quantity'] as num?)?.toDouble(),
      unit: json['unit'] as String?,
      minStock: (json['minStock'] as num?)?.toDouble(),
      location: json['location'] as String?,
      barcode: json['barcode'] as String?,
    );
  }

  bool get isLowStock => minStock != null && quantity != null && quantity! <= minStock!;
}

// Providers
final stockSearchQueryProvider = StateProvider<String>((ref) => '');

final stockItemsProvider = FutureProvider.autoDispose.family<List<StockItem>, String>(
  (ref, query) async {
    final dio = ref.watch(dioProvider);
    final params = query.isNotEmpty ? {'search': query} : null;
    final res = await dio.get('/api/stock-items', queryParameters: params);
    final list = res.data as List;
    return list.map((e) => StockItem.fromJson(e as Map<String, dynamic>)).toList();
  },
);

class StockRepository {
  final Dio _dio;
  StockRepository(this._dio);

  Future<StockItem> getById(int id) async {
    final res = await _dio.get('/api/stock-items/$id');
    return StockItem.fromJson(res.data as Map<String, dynamic>);
  }

  Future<void> addMovement(Map<String, dynamic> data) async {
    await _dio.post('/api/stock-movements', data: data);
  }
}

final stockRepositoryProvider = Provider.autoDispose<StockRepository>(
  (ref) => StockRepository(ref.watch(dioProvider)),
);

// Screen
class StockScreen extends ConsumerStatefulWidget {
  const StockScreen({super.key});

  @override
  ConsumerState<StockScreen> createState() => _StockScreenState();
}

class _StockScreenState extends ConsumerState<StockScreen> {
  final _searchCtrl = TextEditingController();

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  void _onSearch(String q) {
    ref.read(stockSearchQueryProvider.notifier).state = q.trim();
  }

  Future<void> _scanBarcode() async {
    final result = await showModalBottomSheet<String>(
      context: context,
      backgroundColor: AppTheme.bgDark,
      builder: (_) => _BarcodeScanSheet(),
    );
    if (result != null && result.isNotEmpty) {
      _searchCtrl.text = result;
      _onSearch(result);
    }
  }

  @override
  Widget build(BuildContext context) {
    final query = ref.watch(stockSearchQueryProvider);
    final stockAsync = ref.watch(stockItemsProvider(query));

    return Scaffold(
      backgroundColor: AppTheme.bgDark,
      appBar: AppBar(
        title: const Text('Stok Yönetimi'),
        actions: [
          IconButton(
            icon: const Icon(Icons.qr_code_scanner_rounded),
            onPressed: _scanBarcode,
            tooltip: 'Barkod Tara',
          ),
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () => ref.invalidate(stockItemsProvider),
          ),
        ],
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 10, 14, 4),
            child: TextField(
              controller: _searchCtrl,
              onChanged: _onSearch,
              decoration: InputDecoration(
                hintText: 'Stok adı, kodu veya barkod ara...',
                prefixIcon: const Icon(Icons.search_rounded, size: 18),
                suffixIcon: query.isNotEmpty
                    ? IconButton(
                        icon: const Icon(Icons.clear, size: 16),
                        onPressed: () {
                          _searchCtrl.clear();
                          _onSearch('');
                        },
                      )
                    : null,
                isDense: true,
              ),
              style: const TextStyle(color: AppTheme.textPrimary, fontSize: 13),
            ),
          ),
          Expanded(
            child: stockAsync.when(
              data: (items) {
                if (items.isEmpty) {
                  return EmptyState(
                    icon: Icons.inventory_2_rounded,
                    title: 'Stok bulunamadı',
                    subtitle: query.isNotEmpty
                        ? '"$query" için sonuç yok.'
                        : 'Stok kayıtları bulunamadı.',
                  );
                }
                return RefreshIndicator(
                  onRefresh: () async => ref.invalidate(stockItemsProvider),
                  color: AppTheme.primary,
                  backgroundColor: AppTheme.cardDark,
                  child: ListView.builder(
                    padding: const EdgeInsets.fromLTRB(14, 8, 14, 20),
                    itemCount: items.length,
                    itemBuilder: (_, i) =>
                        _StockCard(item: items[i], repo: ref.read(stockRepositoryProvider)),
                  ),
                );
              },
              loading: () => ListView(
                padding: const EdgeInsets.all(14),
                children: const [
                  LoadingShimmer(height: 80),
                  LoadingShimmer(height: 80),
                  LoadingShimmer(height: 80),
                ],
              ),
              error: (e, _) => ErrorRetry(
                message: 'Stok yüklenemedi',
                onRetry: () => ref.invalidate(stockItemsProvider),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _StockCard extends ConsumerWidget {
  final StockItem item;
  final StockRepository repo;
  const _StockCard({required this.item, required this.repo});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isLow = item.isLowStock;

    return KobCard(
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: isLow
                  ? AppTheme.dangerBg
                  : AppTheme.primary.withOpacity(0.1),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Icon(
              Icons.inventory_2_rounded,
              color: isLow ? AppTheme.danger : AppTheme.primary,
              size: 20,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(item.name,
                    style: const TextStyle(
                        color: AppTheme.textPrimary,
                        fontWeight: FontWeight.w600,
                        fontSize: 14)),
                if (item.code != null)
                  Text(item.code!,
                      style: const TextStyle(
                          color: AppTheme.textSecondary,
                          fontSize: 11,
                          fontFamily: 'monospace')),
                if (item.location != null)
                  Row(
                    children: [
                      const Icon(Icons.location_on_rounded,
                          size: 11, color: AppTheme.textSecondary),
                      const SizedBox(width: 2),
                      Text(item.location!,
                          style: const TextStyle(
                              color: AppTheme.textSecondary, fontSize: 11)),
                    ],
                  ),
              ],
            ),
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                '${item.quantity?.toStringAsFixed(0) ?? '-'} ${item.unit ?? ''}',
                style: TextStyle(
                  color: isLow ? AppTheme.danger : AppTheme.textPrimary,
                  fontWeight: FontWeight.bold,
                  fontSize: 15,
                ),
              ),
              if (isLow)
                const Text('Kritik',
                    style: TextStyle(color: AppTheme.danger, fontSize: 10)),
              const SizedBox(height: 4),
              GestureDetector(
                onTap: () => _showMovementDialog(context, ref),
                child: Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: AppTheme.primary.withOpacity(0.12),
                    borderRadius: BorderRadius.circular(6),
                  ),
                  child: const Text('Hareket',
                      style: TextStyle(
                          color: AppTheme.primary,
                          fontSize: 11,
                          fontWeight: FontWeight.w600)),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  void _showMovementDialog(BuildContext context, WidgetRef ref) {
    final qtyCtrl = TextEditingController();
    String movType = 'OUT';
    final formKey = GlobalKey<FormState>();

    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(builder: (ctx, setDialogState) {
        return AlertDialog(
          backgroundColor: AppTheme.cardDark,
          title: Text('Stok Hareketi - ${item.name}',
              style: const TextStyle(color: AppTheme.textPrimary, fontSize: 14)),
          content: Form(
            key: formKey,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                SegmentedButton<String>(
                  segments: const [
                    ButtonSegment(value: 'IN', label: Text('Giriş')),
                    ButtonSegment(value: 'OUT', label: Text('Çıkış')),
                  ],
                  selected: {movType},
                  onSelectionChanged: (s) =>
                      setDialogState(() => movType = s.first),
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: qtyCtrl,
                  keyboardType: TextInputType.number,
                  decoration: const InputDecoration(labelText: 'Miktar'),
                  style: const TextStyle(color: AppTheme.textPrimary),
                  validator: (v) {
                    if (v == null || v.isEmpty) return 'Zorunlu';
                    if (double.tryParse(v) == null) return 'Sayı girin';
                    return null;
                  },
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
                onPressed: () => Navigator.pop(ctx), child: const Text('İptal')),
            ElevatedButton(
              onPressed: () async {
                if (!formKey.currentState!.validate()) return;
                try {
                  await repo.addMovement({
                    'stockItemId': item.id,
                    'quantity': double.tryParse(qtyCtrl.text),
                    'type': movType,
                  });
                  ref.invalidate(stockItemsProvider);
                  if (ctx.mounted) {
                    Navigator.pop(ctx);
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(
                          content: Text('Hareket kaydedildi'),
                          backgroundColor: AppTheme.successBg),
                    );
                  }
                } catch (e) {
                  if (ctx.mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                          content: Text('Hata: $e'),
                          backgroundColor: AppTheme.dangerBg),
                    );
                    Navigator.pop(ctx);
                  }
                }
              },
              child: const Text('Kaydet'),
            ),
          ],
        );
      }),
    );
  }
}

class _BarcodeScanSheet extends StatefulWidget {
  @override
  State<_BarcodeScanSheet> createState() => _BarcodeScanSheetState();
}

class _BarcodeScanSheetState extends State<_BarcodeScanSheet> {
  final MobileScannerController controller = MobileScannerController();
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
                const Text('Stok Barkod Tara',
                    style: TextStyle(
                        color: AppTheme.textPrimary, fontWeight: FontWeight.w600)),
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
