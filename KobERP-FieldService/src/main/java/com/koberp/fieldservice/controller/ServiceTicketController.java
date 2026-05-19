package com.koberp.fieldservice.controller;

import com.koberp.fieldservice.dto.ServiceTicketDTO;
import com.koberp.fieldservice.dto.SlaConfigDTO;
import com.koberp.fieldservice.dto.TicketCommentDTO;
import com.koberp.fieldservice.entity.ServiceTicket;
import com.koberp.fieldservice.entity.SlaConfig;
import com.koberp.fieldservice.entity.TicketComment;
import com.koberp.fieldservice.service.ServiceTicketService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/tickets")
@RequiredArgsConstructor
public class ServiceTicketController {

    private static final String DEFAULT_COMPANY = "default";

    private final ServiceTicketService ticketService;

    @GetMapping
    public ResponseEntity<List<ServiceTicket>> getAll(
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(ticketService.findAll(companyId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ServiceTicket> getById(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(ticketService.findById(id, companyId));
    }

    @GetMapping("/ticket-no/{ticketNo}")
    public ResponseEntity<ServiceTicket> getByTicketNo(@PathVariable String ticketNo) {
        return ResponseEntity.ok(ticketService.findByTicketNo(ticketNo));
    }

    @GetMapping("/status/{status}")
    public ResponseEntity<List<ServiceTicket>> getByStatus(
            @PathVariable ServiceTicket.TicketStatus status,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(ticketService.findByStatus(status, companyId));
    }

    @GetMapping("/technician/{technicianId}")
    public ResponseEntity<List<ServiceTicket>> getByTechnician(
            @PathVariable Long technicianId,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(ticketService.findByTechnician(technicianId, companyId));
    }

    @GetMapping("/device/{deviceId}")
    public ResponseEntity<List<ServiceTicket>> getByDevice(
            @PathVariable Long deviceId,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(ticketService.findByDevice(deviceId, companyId));
    }

    @PostMapping
    public ResponseEntity<ServiceTicket> create(
            @Valid @RequestBody ServiceTicketDTO dto,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ticketService.create(dto, companyId));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ServiceTicket> update(
            @PathVariable Long id,
            @Valid @RequestBody ServiceTicketDTO dto,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(ticketService.update(id, dto, companyId));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<ServiceTicket> updateStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        ServiceTicket.TicketStatus newStatus = ServiceTicket.TicketStatus.valueOf(body.get("status"));
        return ResponseEntity.ok(ticketService.updateStatus(id, newStatus, companyId));
    }

    @PutMapping("/{id}/assign")
    public ResponseEntity<ServiceTicket> assignTechnician(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        Long technicianId = Long.valueOf(body.get("technicianId").toString());
        String technicianName = body.get("technicianName").toString();
        return ResponseEntity.ok(ticketService.assignTechnician(id, technicianId, technicianName, companyId));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        ticketService.delete(id, companyId);
        return ResponseEntity.noContent().build();
    }

    // --- Comments ---

    @GetMapping("/{id}/comments")
    public ResponseEntity<List<TicketComment>> getComments(@PathVariable Long id) {
        return ResponseEntity.ok(ticketService.getComments(id));
    }

    @PostMapping("/{id}/comments")
    public ResponseEntity<TicketComment> addComment(@PathVariable Long id, @Valid @RequestBody TicketCommentDTO dto,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        dto.setTicketId(id);
        return ResponseEntity.status(HttpStatus.CREATED).body(ticketService.addComment(dto, companyId));
    }

    // --- SLA Config ---

    @GetMapping("/sla-config")
    public ResponseEntity<List<SlaConfig>> getSlaConfigs() {
        return ResponseEntity.ok(ticketService.getAllSlaConfigs());
    }

    @PostMapping("/sla-config")
    public ResponseEntity<SlaConfig> saveSlaConfig(@RequestBody SlaConfig config) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ticketService.saveSlaConfig(config));
    }

    @DeleteMapping("/sla-config/{id}")
    public ResponseEntity<Void> deleteSlaConfig(@PathVariable Long id) {
        ticketService.deleteSlaConfig(id);
        return ResponseEntity.noContent().build();
    }

    // --- Dashboard ---

    @GetMapping("/dashboard/stats")
    public ResponseEntity<Map<String, Object>> getDashboardStats(
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(ticketService.getDashboardStats(companyId));
    }
}
