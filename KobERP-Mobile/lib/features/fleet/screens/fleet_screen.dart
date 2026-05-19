import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:dio/dio.dart';
import '../../../app/theme.dart';
import '../../../core/network/dio_client.dart';
import '../../../shared/widgets/common_widgets.dart';

// Models
class Vehicle {
  final int? id;
  final String plate;
  final String brand;
  final String model;
  final String? driverName;
  final double? currentKm;
  final String? status;
  final String? fuelType;

  Vehicle({
    this.id,
    required this.plate,
    required this.brand,
    required this.model,
    this.driverName,
    this.currentKm,
    this.status,
    this.fuelType,
  });

  factory Vehicle.fromJson(Map<String, dynamic> json) {
    return Vehicle(
      id: json['id'] as int?,
      plate: json['plate'] as String? ?? '',
      brand: json['brand'] as String? ?? '',
      model: json['model'] as String? ?? '',
      driverName: json['driverName'] as String?,
      currentKm: (json['currentKm'] as num?)?.toDouble(),
      status: json['status'] as String?,
      fuelType: json['fuelType'] as String?,
    );
  }
}

// Providers
final vehicleListProvider = FutureProvider.autoDispose<List<Vehicle>>((ref) async {
  final dio = ref.watch(dioProvider);
  final res = await dio.get('/api/fleet/vehicles');
  final list = res.data as List;
  return list.map((e) => Vehicle.fromJson(e as Map<String, dynamic>)).toList();
});

class FleetRepository {
  final Dio _dio;
  FleetRepository(this._dio);

  Future<void> addFuelEntry(Map<String, dynamic> data) async {
    await _dio.post('/api/fleet/fuel', data: data);
  }
}

final fleetRepositoryProvider = Provider.autoDispose<FleetRepository>(
  (ref) => FleetRepository(ref.watch(dioProvider)),
);

// Main Screen
class FleetScreen extends ConsumerWidget {
  const FleetScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final vehiclesAsync = ref.watch(vehicleListProvider);

    return Scaffold(
      backgroundColor: AppTheme.bgDark,
      appBar: AppBar(
        title: const Text('Filo Yönetimi'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () => ref.invalidate(vehicleListProvider),
          ),
        ],
      ),
      body: vehiclesAsync.when(
        data: (vehicles) {
          if (vehicles.isEmpty) {
            return const EmptyState(
              icon: Icons.directions_car_rounded,
              title: 'Araç bulunamadı',
              subtitle: 'Sisteme kayıtlı araç yok.',
            );
          }
          return RefreshIndicator(
            onRefresh: () async => ref.invalidate(vehicleListProvider),
            color: AppTheme.primary,
            backgroundColor: AppTheme.cardDark,
            child: ListView.builder(
              padding: const EdgeInsets.all(14),
              itemCount: vehicles.length,
              itemBuilder: (_, i) => _VehicleCard(vehicle: vehicles[i]),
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
          message: 'Araçlar yüklenemedi',
          onRetry: () => ref.invalidate(vehicleListProvider),
        ),
      ),
    );
  }
}

class _VehicleCard extends ConsumerWidget {
  final Vehicle vehicle;
  const _VehicleCard({required this.vehicle});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isActive = vehicle.status == 'ACTIVE';

    return KobCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: AppTheme.primary.withOpacity(0.15),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: const Icon(Icons.directions_car_rounded, color: AppTheme.primary, size: 22),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      vehicle.plate,
                      style: const TextStyle(
                          color: AppTheme.textPrimary,
                          fontWeight: FontWeight.bold,
                          fontSize: 16,
                          fontFamily: 'monospace'),
                    ),
                    Text(
                      '${vehicle.brand} ${vehicle.model}',
                      style: const TextStyle(color: AppTheme.textSecondary, fontSize: 13),
                    ),
                  ],
                ),
              ),
              StatusBadge(
                label: isActive ? 'Aktif' : (vehicle.status ?? 'Bilinmiyor'),
                bgColor: isActive ? AppTheme.successBg : AppTheme.cardDark2,
                textColor: isActive ? AppTheme.success : AppTheme.textSecondary,
              ),
            ],
          ),
          if (vehicle.driverName != null || vehicle.currentKm != null) ...[
            const SizedBox(height: 10),
            const Divider(color: AppTheme.border, height: 1),
            const SizedBox(height: 10),
            Row(
              children: [
                if (vehicle.driverName != null) ...[
                  const Icon(Icons.person_rounded, size: 14, color: AppTheme.textSecondary),
                  const SizedBox(width: 4),
                  Text(vehicle.driverName!,
                      style: const TextStyle(color: AppTheme.textSecondary, fontSize: 12)),
                  const SizedBox(width: 12),
                ],
                if (vehicle.currentKm != null) ...[
                  const Icon(Icons.speed_rounded, size: 14, color: AppTheme.textSecondary),
                  const SizedBox(width: 4),
                  Text('${vehicle.currentKm!.toStringAsFixed(0)} km',
                      style: const TextStyle(color: AppTheme.textSecondary, fontSize: 12)),
                ],
                const Spacer(),
                TextButton.icon(
                  onPressed: () => _showFuelDialog(context, ref),
                  icon: const Icon(Icons.local_gas_station_rounded, size: 14),
                  label: const Text('Yakıt', style: TextStyle(fontSize: 12)),
                  style: TextButton.styleFrom(foregroundColor: AppTheme.warning),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }

  void _showFuelDialog(BuildContext context, WidgetRef ref) {
    final kmCtrl = TextEditingController(text: vehicle.currentKm?.toStringAsFixed(0));
    final litersCtrl = TextEditingController();
    final costCtrl = TextEditingController();
    final formKey = GlobalKey<FormState>();

    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppTheme.cardDark,
        title: Text('Yakıt Girişi - ${vehicle.plate}',
            style: const TextStyle(color: AppTheme.textPrimary, fontSize: 15)),
        content: Form(
          key: formKey,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              _dialogField(kmCtrl, 'Mevcut KM', TextInputType.number),
              const SizedBox(height: 10),
              _dialogField(litersCtrl, 'Yakıt (Litre)', TextInputType.number),
              const SizedBox(height: 10),
              _dialogField(costCtrl, 'Tutar (TRY)', TextInputType.number),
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
                await ref.read(fleetRepositoryProvider).addFuelEntry({
                  'vehicleId': vehicle.id,
                  'currentKm': double.tryParse(kmCtrl.text) ?? vehicle.currentKm,
                  'liters': double.tryParse(litersCtrl.text),
                  'cost': double.tryParse(costCtrl.text),
                  'currency': 'TRY',
                  'fuelType': vehicle.fuelType ?? 'GASOLINE',
                });
                ref.invalidate(vehicleListProvider);
                if (ctx.mounted) {
                  Navigator.pop(ctx);
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(
                        content: Text('Yakıt girişi kaydedildi'),
                        backgroundColor: AppTheme.successBg),
                  );
                }
              } catch (e) {
                if (ctx.mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text('Hata: $e'), backgroundColor: AppTheme.dangerBg),
                  );
                  Navigator.pop(ctx);
                }
              }
            },
            child: const Text('Kaydet'),
          ),
        ],
      ),
    );
  }

  Widget _dialogField(TextEditingController ctrl, String label, TextInputType type) {
    return TextFormField(
      controller: ctrl,
      keyboardType: type,
      decoration: InputDecoration(labelText: label),
      style: const TextStyle(color: AppTheme.textPrimary),
      validator: (v) => (v == null || v.isEmpty) ? 'Zorunlu alan' : null,
    );
  }
}
