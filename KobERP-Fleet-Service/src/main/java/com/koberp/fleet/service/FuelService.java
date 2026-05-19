package com.koberp.fleet.service;

import com.koberp.fleet.dto.FuelRecordRequest;
import com.koberp.fleet.dto.FuelRecordResponse;
import com.koberp.fleet.entity.FuelRecord;
import com.koberp.fleet.entity.Vehicle;
import com.koberp.fleet.exception.ResourceNotFoundException;
import com.koberp.fleet.repository.FuelRecordRepository;
import com.koberp.fleet.repository.VehicleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class FuelService {

    private final FuelRecordRepository fuelRecordRepository;
    private final VehicleRepository vehicleRepository;

    private static final Set<String> VALID_FUEL_TYPES = Set.of("BENZIN", "MOTORIN", "LPG", "ELEKTRIK");

    @Transactional
    public FuelRecordResponse createFuelRecord(FuelRecordRequest request, String companyId) {
        if (!VALID_FUEL_TYPES.contains(request.getFuelType())) {
            throw new IllegalArgumentException("Geçersiz yakıt tipi: " + request.getFuelType());
        }
        Vehicle vehicle = vehicleRepository.findByIdAndCompanyId(request.getVehicleId(), companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Araç bulunamadı: " + request.getVehicleId()));

        FuelRecord record = mapToEntity(request, vehicle.getPlateNumber());
        record.setCompanyId(companyId);

        // Auto-calculate total cost if not provided
        if (record.getTotalCost() == null) {
            record.setTotalCost(request.getLiters().multiply(request.getPricePerLiter()));
        }

        // Update vehicle current km if higher
        if (vehicle.getCurrentKm() == null || request.getCurrentKm() > vehicle.getCurrentKm()) {
            vehicle.setCurrentKm(request.getCurrentKm());
            vehicleRepository.save(vehicle);
        }

        return mapToResponse(fuelRecordRepository.save(record));
    }

    @Transactional
    public FuelRecordResponse updateFuelRecord(Long id, FuelRecordRequest request, String companyId) {
        FuelRecord record = fuelRecordRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Yakıt kaydı bulunamadı: " + id));

        Vehicle vehicle = vehicleRepository.findByIdAndCompanyId(request.getVehicleId(), companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Araç bulunamadı: " + request.getVehicleId()));

        record.setVehicleId(vehicle.getId());
        record.setVehiclePlate(vehicle.getPlateNumber());
        record.setFuelDate(request.getFuelDate());
        record.setCurrentKm(request.getCurrentKm());
        record.setLiters(request.getLiters());
        record.setPricePerLiter(request.getPricePerLiter());
        BigDecimal total = request.getTotalCost() != null
                ? request.getTotalCost()
                : request.getLiters().multiply(request.getPricePerLiter());
        record.setTotalCost(total);
        record.setStation(request.getStation());
        record.setFuelType(request.getFuelType());
        record.setNotes(request.getNotes());

        return mapToResponse(fuelRecordRepository.save(record));
    }

    public FuelRecordResponse getFuelRecord(Long id, String companyId) {
        return fuelRecordRepository.findByIdAndCompanyId(id, companyId)
                .map(this::mapToResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Yakıt kaydı bulunamadı: " + id));
    }

    public List<FuelRecordResponse> getAllFuelRecords(Long vehicleId, String fuelType,
                                                       LocalDate startDate, LocalDate endDate, String companyId) {
        return fuelRecordRepository.findByFilters(companyId, vehicleId, fuelType, startDate, endDate)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public void deleteFuelRecord(Long id, String companyId) {
        if (!fuelRecordRepository.findByIdAndCompanyId(id, companyId).isPresent()) {
            throw new ResourceNotFoundException("Yakıt kaydı bulunamadı: " + id);
        }
        fuelRecordRepository.deleteById(id);
    }

    private FuelRecord mapToEntity(FuelRecordRequest req, String vehiclePlate) {
        FuelRecord f = new FuelRecord();
        f.setVehicleId(req.getVehicleId());
        f.setVehiclePlate(vehiclePlate);
        f.setFuelDate(req.getFuelDate());
        f.setCurrentKm(req.getCurrentKm());
        f.setLiters(req.getLiters());
        f.setPricePerLiter(req.getPricePerLiter());
        f.setTotalCost(req.getTotalCost());
        f.setStation(req.getStation());
        f.setFuelType(req.getFuelType());
        f.setNotes(req.getNotes());
        return f;
    }

    private FuelRecordResponse mapToResponse(FuelRecord f) {
        FuelRecordResponse r = new FuelRecordResponse();
        r.setId(f.getId());
        r.setVehicleId(f.getVehicleId());
        r.setVehiclePlate(f.getVehiclePlate());
        r.setFuelDate(f.getFuelDate());
        r.setCurrentKm(f.getCurrentKm());
        r.setLiters(f.getLiters());
        r.setPricePerLiter(f.getPricePerLiter());
        r.setTotalCost(f.getTotalCost());
        r.setStation(f.getStation());
        r.setFuelType(f.getFuelType());
        r.setNotes(f.getNotes());
        r.setCreatedAt(f.getCreatedAt());
        r.setUpdatedAt(f.getUpdatedAt());
        return r;
    }
}
