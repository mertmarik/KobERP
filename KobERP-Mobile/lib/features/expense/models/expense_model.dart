import 'package:flutter/material.dart';

enum ExpenseStatus {
  TASLAK,
  ONAY_BEKLIYOR,
  YONETICI_ONAYLADI,
  MUHASEBE_ONAYLADI,
  ODENDI,
  REDDEDILDI,
}

extension ExpenseStatusExt on ExpenseStatus {
  String get label {
    switch (this) {
      case ExpenseStatus.TASLAK: return 'Taslak';
      case ExpenseStatus.ONAY_BEKLIYOR: return 'Onay Bekliyor';
      case ExpenseStatus.YONETICI_ONAYLADI: return 'Yönetici Onayladı';
      case ExpenseStatus.MUHASEBE_ONAYLADI: return 'Muhasebe Onayladı';
      case ExpenseStatus.ODENDI: return 'Ödendi';
      case ExpenseStatus.REDDEDILDI: return 'Reddedildi';
    }
  }

  Color get color {
    switch (this) {
      case ExpenseStatus.TASLAK: return const Color(0xFF94A3B8);
      case ExpenseStatus.ONAY_BEKLIYOR: return const Color(0xFFFBBF24);
      case ExpenseStatus.YONETICI_ONAYLADI: return const Color(0xFF38BDF8);
      case ExpenseStatus.MUHASEBE_ONAYLADI: return const Color(0xFF34D399);
      case ExpenseStatus.ODENDI: return const Color(0xFF34D399);
      case ExpenseStatus.REDDEDILDI: return const Color(0xFFF87171);
    }
  }

  Color get bgColor {
    switch (this) {
      case ExpenseStatus.TASLAK: return const Color(0xFF1E293B);
      case ExpenseStatus.ONAY_BEKLIYOR: return const Color(0xFF422006);
      case ExpenseStatus.YONETICI_ONAYLADI: return const Color(0xFF0C4A6E);
      case ExpenseStatus.MUHASEBE_ONAYLADI: return const Color(0xFF064E3B);
      case ExpenseStatus.ODENDI: return const Color(0xFF064E3B);
      case ExpenseStatus.REDDEDILDI: return const Color(0xFF450A0A);
    }
  }
}

class ExpenseReport {
  final int? id;
  final String? reportNo;
  final String title;
  final String? description;
  final double? totalAmount;
  final String? currency;
  final String status;
  final String? submittedAt;
  final String? createdAt;
  final List<ExpenseItem> items;

  ExpenseReport({
    this.id,
    this.reportNo,
    required this.title,
    this.description,
    this.totalAmount,
    this.currency,
    required this.status,
    this.submittedAt,
    this.createdAt,
    this.items = const [],
  });

  factory ExpenseReport.fromJson(Map<String, dynamic> json) {
    return ExpenseReport(
      id: json['id'] as int?,
      reportNo: json['reportNo'] as String?,
      title: json['title'] as String? ?? '',
      description: json['description'] as String?,
      totalAmount: (json['totalAmount'] as num?)?.toDouble(),
      currency: json['currency'] as String?,
      status: json['status'] as String? ?? 'TASLAK',
      submittedAt: json['submittedAt'] as String?,
      createdAt: json['createdAt'] as String?,
      items: (json['items'] as List? ?? [])
          .map((e) => ExpenseItem.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }

  ExpenseStatus get statusEnum {
    try {
      return ExpenseStatus.values.firstWhere((e) => e.name == status);
    } catch (_) {
      return ExpenseStatus.TASLAK;
    }
  }
}

class ExpenseItem {
  final int? id;
  final String category;
  final String description;
  final double amount;
  final String currency;
  final String? receiptUrl;
  final String? expenseDate;

  ExpenseItem({
    this.id,
    required this.category,
    required this.description,
    required this.amount,
    this.currency = 'TRY',
    this.receiptUrl,
    this.expenseDate,
  });

  factory ExpenseItem.fromJson(Map<String, dynamic> json) {
    return ExpenseItem(
      id: json['id'] as int?,
      category: json['category'] as String? ?? '',
      description: json['description'] as String? ?? '',
      amount: (json['amount'] as num?)?.toDouble() ?? 0,
      currency: json['currency'] as String? ?? 'TRY',
      receiptUrl: json['receiptUrl'] as String?,
      expenseDate: json['expenseDate'] as String?,
    );
  }

  Map<String, dynamic> toJson() => {
    'category': category,
    'description': description,
    'amount': amount,
    'currency': currency,
    if (expenseDate != null) 'expenseDate': expenseDate,
  };
}
