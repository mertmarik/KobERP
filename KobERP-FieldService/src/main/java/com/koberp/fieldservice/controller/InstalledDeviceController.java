package com.koberp.fieldservice.controller;

import com.koberp.fieldservice.dto.InstalledDeviceDTO;
import com.koberp.fieldservice.entity.DeviceHistory;
import com.koberp.fieldservice.entity.InstalledDevice;
import com.koberp.fieldservice.service.InstalledDeviceService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/devices")
@RequiredArgsConstructor
public class InstalledDeviceController {

    private static final String DEFAULT_COMPANY = "default";

    private final InstalledDeviceService deviceService;

    @GetMapping
    public ResponseEntity<List<InstalledDevice>> getAll(
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(deviceService.findAll(companyId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<InstalledDevice> getById(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(deviceService.findById(id, companyId));
    }

    @GetMapping("/serial/{serialNumber}")
    public ResponseEntity<InstalledDevice> getBySerialNumber(@PathVariable String serialNumber) {
        return ResponseEntity.ok(deviceService.findBySerialNumber(serialNumber));
    }

    @GetMapping("/search")
    public ResponseEntity<List<InstalledDevice>> searchByCustomer(
            @RequestParam String customerName,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(deviceService.searchByCustomer(customerName, companyId));
    }

    @GetMapping("/status/{status}")
    public ResponseEntity<List<InstalledDevice>> getByStatus(
            @PathVariable InstalledDevice.DeviceStatus status,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(deviceService.findByStatus(status, companyId));
    }

    @PostMapping
    public ResponseEntity<InstalledDevice> create(
            @Valid @RequestBody InstalledDeviceDTO dto,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(deviceService.create(dto, companyId));
    }

    @PutMapping("/{id}")
    public ResponseEntity<InstalledDevice> update(
            @PathVariable Long id,
            @Valid @RequestBody InstalledDeviceDTO dto,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(deviceService.update(id, dto, companyId));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        deviceService.delete(id, companyId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/history")
    public ResponseEntity<List<DeviceHistory>> getHistory(@PathVariable Long id) {
        return ResponseEntity.ok(deviceService.getDeviceHistory(id));
    }

    @PostMapping("/{id}/history")
    public ResponseEntity<DeviceHistory> addHistory(
            @PathVariable Long id,
            @RequestBody DeviceHistory history,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(deviceService.addHistory(id, history, companyId));
    }
}
