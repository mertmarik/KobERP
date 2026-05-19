package com.koberp.fleet.service;

import com.koberp.fleet.dto.MaintenanceRecordRequest;
import com.koberp.fleet.dto.MaintenanceRecordResponse;
import com.koberp.fleet.entity.MaintenanceRecord;
import com.koberp.fleet.entity.Vehicle;
import com.koberp.fleet.exception.ResourceNotFoundException;
import com.koberp.fleet.repository.MaintenanceRepository;
import com.koberp.fleet.repository.VehicleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class MaintenanceService {

    private final MaintenanceRepository maintenanceRepository;
    private final VehicleRepository vehicleRepository;

    private static final Set<String> VALID_TYPES = Set.of(
            "BAKIM", "MUAYENE", "TRAFIK_SIGORTASI", "KASKO", "DIGER");

    @Transactional
    public MaintenanceRecordResponse createRecord(MaintenanceRecordRequest request, String companyId) {
        if (!VALID_TYPES.contains(request.getMaintenanceType())) {
            throw new IllegalArgumentException("Geçersiz bakım tipi: " + request.getMaintenanceType());
        }
        Vehicle vehicle = vehicleRepository.findByIdAndCompanyId(request.getVehicleId(), companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Araç bulunamadı: " + request.getVehicleId()));

        MaintenanceRecord record = mapToEntity(request, vehicle.getPlateNumber());
        record.setCompanyId(companyId);
        MaintenanceRecord saved = maintenanceRepository.save(record);

        // Update vehicle expiry dates based on maintenance type
        updateVehicleExpiryDate(vehicle, request);
        vehicleRepository.save(vehicle);

        return mapToResponse(saved);
    }

    @Transactional
    public MaintenanceRecordResponse updateRecord(Long id, MaintenanceRecordRequest request, String companyId) {
        MaintenanceRecord record = maintenanceRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Bakım kaydı bulunamadı: " + id));

        Vehicle vehicle = vehicleRepository.findByIdAndCompanyId(request.getVehicleId(), companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Araç bulunamadı: " + request.getVehicleId()));

        record.setVehicleId(vehicle.getId());
        record.setVehiclePlate(vehicle.getPlateNumber());
        record.setMaintenanceType(request.getMaintenanceType());
        record.setDescription(request.getDescription());
        record.setMaintenanceDate(request.getMaintenanceDate());
        record.setCost(request.getCost());
        record.setServiceProvider(request.getServiceProvider());
        record.setCurrentKm(request.getCurrentKm());
        record.setNextDate(request.getNextDate());
        record.setNotes(request.getNotes());

        return mapToResponse(maintenanceRepository.save(record));
    }

    public MaintenanceRecordResponse getRecord(Long id, String companyId) {
        return maintenanceRepository.findByIdAndCompanyId(id, companyId)
                .map(this::mapToResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Bakım kaydı bulunamadı: " + id));
    }

    public List<MaintenanceRecordResponse> getAllRecords(Long vehicleId, String type,
                                                         LocalDate startDate, LocalDate endDate, String companyId) {
        return maintenanceRepository.findByFilters(companyId, vehicleId, type, startDate, endDate)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public void deleteRecord(Long id, String companyId) {
        if (!maintenanceRepository.findByIdAndCompanyId(id, companyId).isPresent()) {
            throw new ResourceNotFoundException("Bakım kaydı bulunamadı: " + id);
        }
        maintenanceRepository.deleteById(id);
    }

    private void updateVehicleExpiryDate(Vehicle vehicle, MaintenanceRecordRequest request) {
        if (request.getNextDate() == null) return;
        switch (request.getMaintenanceType()) {
            case "TRAFIK_SIGORTASI" -> vehicle.setTrafficInsuranceExpiry(request.getNextDate());
            case "KASKO" -> vehicle.setKaskoExpiry(request.getNextDate());
            case "MUAYENE" -> vehicle.setInspectionExpiry(request.getNextDate());
            case "BAKIM" -> vehicle.setNextMaintenanceDate(request.getNextDate());
        }
    }

    private MaintenanceRecord mapToEntity(MaintenanceRecordRequest req, String vehiclePlate) {
        MaintenanceRecord m = new MaintenanceRecord();
        m.setVehicleId(req.getVehicleId());
        m.setVehiclePlate(vehiclePlate);
        m.setMaintenanceType(req.getMaintenanceType());
        m.setDescription(req.getDescription());
        m.setMaintenanceDate(req.getMaintenanceDate());
        m.setCost(req.getCost());
        m.setServiceProvider(req.getServiceProvider());
        m.setCurrentKm(req.getCurrentKm());
        m.setNextDate(req.getNextDate());
        m.setNotes(req.getNotes());
        return m;
    }

    private MaintenanceRecordResponse mapToResponse(MaintenanceRecord m) {
        MaintenanceRecordResponse r = new MaintenanceRecordResponse();
        r.setId(m.getId());
        r.setVehicleId(m.getVehicleId());
        r.setVehiclePlate(m.getVehiclePlate());
        r.setMaintenanceType(m.getMaintenanceType());
        r.setDescription(m.getDescription());
        r.setMaintenanceDate(m.getMaintenanceDate());
        r.setCost(m.getCost());
        r.setServiceProvider(m.getServiceProvider());
        r.setCurrentKm(m.getCurrentKm());
        r.setNextDate(m.getNextDate());
        r.setNotes(m.getNotes());
        r.setCreatedAt(m.getCreatedAt());
        r.setUpdatedAt(m.getUpdatedAt());
        return r;
    }
}
