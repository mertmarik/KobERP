import 'package:flutter/material.dart';

enum TicketStatus { OPEN, IN_PROGRESS, WAITING_PARTS, WAITING_CUSTOMER, RESOLVED, CLOSED }

enum TicketCategory { ARIZA, BAKIM, GARANTI, BILGI, SIKAYET }

enum TicketPriority { LOW, MEDIUM, HIGH, CRITICAL }

extension TicketStatusExt on TicketStatus {
  String get label {
    switch (this) {
      case TicketStatus.OPEN: return 'Açık';
      case TicketStatus.IN_PROGRESS: return 'Devam Ediyor';
      case TicketStatus.WAITING_PARTS: return 'Parça Bekliyor';
      case TicketStatus.WAITING_CUSTOMER: return 'Müşteri Bekliyor';
      case TicketStatus.RESOLVED: return 'Çözüldü';
      case TicketStatus.CLOSED: return 'Kapalı';
    }
  }

  Color get color {
    switch (this) {
      case TicketStatus.OPEN: return const Color(0xFF38BDF8);
      case TicketStatus.IN_PROGRESS: return const Color(0xFFFBBF24);
      case TicketStatus.WAITING_PARTS: return const Color(0xFFF97316);
      case TicketStatus.WAITING_CUSTOMER: return const Color(0xFFA78BFA);
      case TicketStatus.RESOLVED: return const Color(0xFF34D399);
      case TicketStatus.CLOSED: return const Color(0xFF94A3B8);
    }
  }

  Color get bgColor {
    switch (this) {
      case TicketStatus.OPEN: return const Color(0xFF0C4A6E);
      case TicketStatus.IN_PROGRESS: return const Color(0xFF422006);
      case TicketStatus.WAITING_PARTS: return const Color(0xFF431407);
      case TicketStatus.WAITING_CUSTOMER: return const Color(0xFF2E1065);
      case TicketStatus.RESOLVED: return const Color(0xFF064E3B);
      case TicketStatus.CLOSED: return const Color(0xFF1E293B);
    }
  }
}

extension TicketPriorityExt on TicketPriority {
  String get label {
    switch (this) {
      case TicketPriority.LOW: return 'Düşük';
      case TicketPriority.MEDIUM: return 'Orta';
      case TicketPriority.HIGH: return 'Yüksek';
      case TicketPriority.CRITICAL: return 'Kritik';
    }
  }

  Color get color {
    switch (this) {
      case TicketPriority.LOW: return const Color(0xFF94A3B8);
      case TicketPriority.MEDIUM: return const Color(0xFF38BDF8);
      case TicketPriority.HIGH: return const Color(0xFFFBBF24);
      case TicketPriority.CRITICAL: return const Color(0xFFF87171);
    }
  }
}

extension TicketCategoryExt on TicketCategory {
  String get label {
    switch (this) {
      case TicketCategory.ARIZA: return 'Arıza';
      case TicketCategory.BAKIM: return 'Bakım';
      case TicketCategory.GARANTI: return 'Garanti';
      case TicketCategory.BILGI: return 'Bilgi';
      case TicketCategory.SIKAYET: return 'Şikayet';
    }
  }
}

class ServiceTicket {
  final int id;
  final String ticketNo;
  final String? customerName;
  final String? customerPhone;
  final String? customerEmail;
  final String channel;
  final String category;
  final String priority;
  final String status;
  final String subject;
  final String? description;
  final String? aiClassification;
  final int? assignedTechnicianId;
  final String? assignedTechnicianName;
  final String? slaDeadline;
  final String createdAt;
  final String? resolvedAt;
  final String? serialNumber;

  ServiceTicket({
    required this.id,
    required this.ticketNo,
    this.customerName,
    this.customerPhone,
    this.customerEmail,
    required this.channel,
    required this.category,
    required this.priority,
    required this.status,
    required this.subject,
    this.description,
    this.aiClassification,
    this.assignedTechnicianId,
    this.assignedTechnicianName,
    this.slaDeadline,
    required this.createdAt,
    this.resolvedAt,
    this.serialNumber,
  });

  factory ServiceTicket.fromJson(Map<String, dynamic> json) {
    return ServiceTicket(
      id: json['id'],
      ticketNo: json['ticketNo'] ?? '',
      customerName: json['customerName'],
      customerPhone: json['customerPhone'],
      customerEmail: json['customerEmail'],
      channel: json['channel'] ?? 'FIELD',
      category: json['category'] ?? 'ARIZA',
      priority: json['priority'] ?? 'MEDIUM',
      status: json['status'] ?? 'OPEN',
      subject: json['subject'] ?? '',
      description: json['description'],
      aiClassification: json['aiClassification'],
      assignedTechnicianId: json['assignedTechnicianId'],
      assignedTechnicianName: json['assignedTechnicianName'],
      slaDeadline: json['slaDeadline'],
      createdAt: json['createdAt'] ?? '',
      resolvedAt: json['resolvedAt'],
      serialNumber: json['serialNumber'],
    );
  }

  TicketStatus get statusEnum =>
      TicketStatus.values.firstWhere((s) => s.name == status, orElse: () => TicketStatus.OPEN);

  TicketPriority get priorityEnum =>
      TicketPriority.values.firstWhere((p) => p.name == priority, orElse: () => TicketPriority.MEDIUM);

  TicketCategory get categoryEnum =>
      TicketCategory.values.firstWhere((c) => c.name == category, orElse: () => TicketCategory.ARIZA);

  Duration? get slaRemaining {
    if (slaDeadline == null) return null;
    try {
      final deadline = DateTime.parse(slaDeadline!);
      return deadline.difference(DateTime.now());
    } catch (_) {
      return null;
    }
  }
}

class TicketComment {
  final int id;
  final int ticketId;
  final String author;
  final String content;
  final String createdAt;

  TicketComment({
    required this.id,
    required this.ticketId,
    required this.author,
    required this.content,
    required this.createdAt,
  });

  factory TicketComment.fromJson(Map<String, dynamic> json) {
    return TicketComment(
      id: json['id'],
      ticketId: json['ticketId'],
      author: json['author'] ?? '',
      content: json['content'] ?? '',
      createdAt: json['createdAt'] ?? '',
    );
  }
}
