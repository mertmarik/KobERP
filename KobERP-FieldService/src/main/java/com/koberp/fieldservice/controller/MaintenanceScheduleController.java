package com.koberp.fieldservice.controller;

import com.koberp.fieldservice.dto.MaintenanceScheduleDTO;
import com.koberp.fieldservice.entity.MaintenanceSchedule;
import com.koberp.fieldservice.service.MaintenanceScheduleService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/maintenance")
@RequiredArgsConstructor
public class MaintenanceScheduleController {

    private final MaintenanceScheduleService scheduleService;

    @GetMapping
    public ResponseEntity<List<MaintenanceSchedule>> getAll() {
        return ResponseEntity.ok(scheduleService.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<MaintenanceSchedule> getById(@PathVariable Long id) {
        return ResponseEntity.ok(scheduleService.findById(id));
    }

    @GetMapping("/device/{deviceId}")
    public ResponseEntity<List<MaintenanceSchedule>> getByDevice(@PathVariable Long deviceId) {
        return ResponseEntity.ok(scheduleService.findByDevice(deviceId));
    }

    @GetMapping("/technician/{technicianId}")
    public ResponseEntity<List<MaintenanceSchedule>> getByTechnician(@PathVariable Long technicianId) {
        return ResponseEntity.ok(scheduleService.findByTechnician(technicianId));
    }

    @GetMapping("/date-range")
    public ResponseEntity<List<MaintenanceSchedule>> getByDateRange(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end) {
        return ResponseEntity.ok(scheduleService.findByDateRange(start, end));
    }

    @GetMapping("/overdue")
    public ResponseEntity<List<MaintenanceSchedule>> getOverdue() {
        return ResponseEntity.ok(scheduleService.findOverdue());
    }

    @PostMapping
    public ResponseEntity<MaintenanceSchedule> create(
            @Valid @RequestBody MaintenanceScheduleDTO dto,
            @RequestHeader(value = "X-Company-Id", defaultValue = "default") String companyId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(scheduleService.create(dto, companyId));
    }

    @PutMapping("/{id}")
    public ResponseEntity<MaintenanceSchedule> update(@PathVariable Long id, @Valid @RequestBody MaintenanceScheduleDTO dto) {
        return ResponseEntity.ok(scheduleService.update(id, dto));
    }

    @PutMapping("/{id}/complete")
    public ResponseEntity<MaintenanceSchedule> complete(@PathVariable Long id) {
        return ResponseEntity.ok(scheduleService.complete(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        scheduleService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
