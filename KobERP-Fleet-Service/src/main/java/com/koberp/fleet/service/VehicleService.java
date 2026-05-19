package com.koberp.fleet.service;

import com.koberp.fleet.dto.*;
import com.koberp.fleet.entity.Vehicle;
import com.koberp.fleet.exception.ResourceNotFoundException;
import com.koberp.fleet.repository.VehicleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class VehicleService {

    private final VehicleRepository vehicleRepository;

    private static final Set<String> VALID_TYPES = Set.of("OWNED", "RENTED");
    private static final Set<String> VALID_STATUSES = Set.of("ACTIVE", "PASSIVE");

    @Transactional
    public VehicleResponse createVehicle(VehicleRequest request, String companyId) {
        if (!VALID_TYPES.contains(request.getVehicleType())) {
            throw new IllegalArgumentException("Araç tipi OWNED veya RENTED olmalıdır.");
        }
        vehicleRepository.findByPlateNumber(request.getPlateNumber()).ifPresent(v -> {
            throw new IllegalArgumentException("Bu plaka numarası zaten kayıtlı: " + request.getPlateNumber());
        });

        Vehicle vehicle = mapToEntity(request);
        vehicle.setCompanyId(companyId);
        return mapToResponse(vehicleRepository.save(vehicle));
    }

    @Transactional
    public VehicleResponse updateVehicle(Long id, VehicleRequest request, String companyId) {
        Vehicle vehicle = vehicleRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Araç bulunamadı: " + id));

        vehicleRepository.findByPlateNumber(request.getPlateNumber()).ifPresent(existing -> {
            if (!existing.getId().equals(id)) {
                throw new IllegalArgumentException("Bu plaka numarası zaten kayıtlı: " + request.getPlateNumber());
            }
        });

        vehicle.setPlateNumber(request.getPlateNumber());
        vehicle.setVehicleType(request.getVehicleType());
        vehicle.setBrand(request.getBrand());
        vehicle.setModel(request.getModel());
        vehicle.setModelYear(request.getModelYear());
        vehicle.setRegistrationNo(request.getRegistrationNo());
        vehicle.setAssignedEmployeeId(request.getAssignedEmployeeId());
        vehicle.setAssignedEmployeeName(request.getAssignedEmployeeName());
        vehicle.setCurrentKm(request.getCurrentKm());
        vehicle.setTrafficInsuranceExpiry(request.getTrafficInsuranceExpiry());
        vehicle.setKaskoExpiry(request.getKaskoExpiry());
        vehicle.setInspectionExpiry(request.getInspectionExpiry());
        vehicle.setNextMaintenanceDate(request.getNextMaintenanceDate());
        vehicle.setNextMaintenanceKm(request.getNextMaintenanceKm());
        vehicle.setNotes(request.getNotes());
        if (request.getStatus() != null && VALID_STATUSES.contains(request.getStatus())) {
            vehicle.setStatus(request.getStatus());
        }

        return mapToResponse(vehicleRepository.save(vehicle));
    }

    @Transactional
    public VehicleResponse updateStatus(Long id, String status, String companyId) {
        if (!VALID_STATUSES.contains(status)) {
            throw new IllegalArgumentException("Durum ACTIVE veya PASSIVE olmalıdır.");
        }
        Vehicle vehicle = vehicleRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Araç bulunamadı: " + id));
        vehicle.setStatus(status);
        return mapToResponse(vehicleRepository.save(vehicle));
    }

    public VehicleResponse getVehicle(Long id, String companyId) {
        return vehicleRepository.findByIdAndCompanyId(id, companyId)
                .map(this::mapToResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Araç bulunamadı: " + id));
    }

    public List<VehicleResponse> getAllVehicles(String search, String status, String companyId) {
        return vehicleRepository.findByFilters(companyId, search, status)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public void deleteVehicle(Long id, String companyId) {
        if (!vehicleRepository.findByIdAndCompanyId(id, companyId).isPresent()) {
            throw new ResourceNotFoundException("Araç bulunamadı: " + id);
        }
        vehicleRepository.deleteById(id);
    }

    public List<AlertResponse> getActiveAlerts(String companyId) {
        LocalDate alertDate = LocalDate.now().plusDays(30);
        List<Vehicle> vehicles = vehicleRepository.findVehiclesWithUpcomingAlerts(alertDate, companyId);

        List<AlertResponse> alerts = new ArrayList<>();
        LocalDate today = LocalDate.now();

        for (Vehicle v : vehicles) {
            addAlertIfNeeded(alerts, v, v.getTrafficInsuranceExpiry(), "TRAFIK_SIGORTASI", "Trafik Sigortası", today);
            addAlertIfNeeded(alerts, v, v.getKaskoExpiry(), "KASKO", "Kasko", today);
            addAlertIfNeeded(alerts, v, v.getInspectionExpiry(), "MUAYENE", "Muayene", today);
            addAlertIfNeeded(alerts, v, v.getNextMaintenanceDate(), "BAKIM", "Periyodik Bakım", today);
        }

        alerts.sort((a, b) -> {
            int levelCompare = b.getAlertLevel().compareTo(a.getAlertLevel());
            if (levelCompare != 0) return levelCompare;
            return Integer.compare(a.getDaysRemaining(), b.getDaysRemaining());
        });

        return alerts;
    }

    private void addAlertIfNeeded(List<AlertResponse> alerts, Vehicle v, LocalDate expiryDate,
                                   String alertType, String alertTypeLabel, LocalDate today) {
        if (expiryDate == null) return;
        long days = ChronoUnit.DAYS.between(today, expiryDate);
        if (days <= 30) {
            String level = days <= 7 ? "DANGER" : "WARNING";
            alerts.add(new AlertResponse(
                    v.getId(), v.getPlateNumber(), v.getBrand(), v.getModel(),
                    alertType, alertTypeLabel, expiryDate, (int) days, level
            ));
        }
    }

    private Vehicle mapToEntity(VehicleRequest req) {
        Vehicle v = new Vehicle();
        v.setPlateNumber(req.getPlateNumber());
        v.setVehicleType(req.getVehicleType());
        v.setBrand(req.getBrand());
        v.setModel(req.getModel());
        v.setModelYear(req.getModelYear());
        v.setRegistrationNo(req.getRegistrationNo());
        v.setAssignedEmployeeId(req.getAssignedEmployeeId());
        v.setAssignedEmployeeName(req.getAssignedEmployeeName());
        v.setCurrentKm(req.getCurrentKm());
        v.setStatus(req.getStatus() != null ? req.getStatus() : "ACTIVE");
        v.setTrafficInsuranceExpiry(req.getTrafficInsuranceExpiry());
        v.setKaskoExpiry(req.getKaskoExpiry());
        v.setInspectionExpiry(req.getInspectionExpiry());
        v.setNextMaintenanceDate(req.getNextMaintenanceDate());
        v.setNextMaintenanceKm(req.getNextMaintenanceKm());
        v.setNotes(req.getNotes());
        return v;
    }

    public VehicleResponse mapToResponse(Vehicle v) {
        VehicleResponse r = new VehicleResponse();
        r.setId(v.getId());
        r.setPlateNumber(v.getPlateNumber());
        r.setVehicleType(v.getVehicleType());
        r.setBrand(v.getBrand());
        r.setModel(v.getModel());
        r.setModelYear(v.getModelYear());
        r.setRegistrationNo(v.getRegistrationNo());
        r.setAssignedEmployeeId(v.getAssignedEmployeeId());
        r.setAssignedEmployeeName(v.getAssignedEmployeeName());
        r.setCurrentKm(v.getCurrentKm());
        r.setStatus(v.getStatus());
        r.setTrafficInsuranceExpiry(v.getTrafficInsuranceExpiry());
        r.setKaskoExpiry(v.getKaskoExpiry());
        r.setInspectionExpiry(v.getInspectionExpiry());
        r.setNextMaintenanceDate(v.getNextMaintenanceDate());
        r.setNextMaintenanceKm(v.getNextMaintenanceKm());
        r.setNotes(v.getNotes());
        r.setCreatedAt(v.getCreatedAt());
        r.setUpdatedAt(v.getUpdatedAt());

        // Calculate alert levels
        LocalDate today = LocalDate.now();
        String alertLevel = "NONE";

        if (v.getTrafficInsuranceExpiry() != null) {
            long days = ChronoUnit.DAYS.between(today, v.getTrafficInsuranceExpiry());
            r.setTrafficInsuranceDaysRemaining((int) days);
            if (days <= 7) alertLevel = "DANGER";
            else if (days <= 30 && !"DANGER".equals(alertLevel)) alertLevel = "WARNING";
        }
        if (v.getKaskoExpiry() != null) {
            long days = ChronoUnit.DAYS.between(today, v.getKaskoExpiry());
            r.setKaskoDaysRemaining((int) days);
            if (days <= 7) alertLevel = "DANGER";
            else if (days <= 30 && !"DANGER".equals(alertLevel)) alertLevel = "WARNING";
        }
        if (v.getInspectionExpiry() != null) {
            long days = ChronoUnit.DAYS.between(today, v.getInspectionExpiry());
            r.setInspectionDaysRemaining((int) days);
            if (days <= 7) alertLevel = "DANGER";
            else if (days <= 30 && !"DANGER".equals(alertLevel)) alertLevel = "WARNING";
        }
        if (v.getNextMaintenanceDate() != null) {
            long days = ChronoUnit.DAYS.between(today, v.getNextMaintenanceDate());
            r.setMaintenanceDaysRemaining((int) days);
            if (days <= 7) alertLevel = "DANGER";
            else if (days <= 30 && !"DANGER".equals(alertLevel)) alertLevel = "WARNING";
        }

        r.setAlertLevel(alertLevel);
        return r;
    }
}
