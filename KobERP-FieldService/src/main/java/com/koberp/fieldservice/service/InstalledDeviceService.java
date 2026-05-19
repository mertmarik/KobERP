package com.koberp.fieldservice.service;

import com.koberp.fieldservice.dto.InstalledDeviceDTO;
import com.koberp.fieldservice.entity.DeviceHistory;
import com.koberp.fieldservice.entity.InstalledDevice;
import com.koberp.fieldservice.repository.DeviceHistoryRepository;
import com.koberp.fieldservice.repository.InstalledDeviceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class InstalledDeviceService {

    private final InstalledDeviceRepository deviceRepository;
    private final DeviceHistoryRepository historyRepository;

    public List<InstalledDevice> findAll(String companyId) {
        return deviceRepository.findAllByCompanyId(companyId);
    }

    public InstalledDevice findById(Long id, String companyId) {
        return deviceRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new RuntimeException("Cihaz bulunamadı: " + id));
    }

    public InstalledDevice findBySerialNumber(String serialNumber) {
        return deviceRepository.findBySerialNumber(serialNumber)
                .orElseThrow(() -> new RuntimeException("Cihaz bulunamadı: " + serialNumber));
    }

    public List<InstalledDevice> searchByCustomer(String customerName, String companyId) {
        return deviceRepository.findByCustomerNameContainingIgnoreCaseAndCompanyId(customerName, companyId);
    }

    public List<InstalledDevice> findByStatus(InstalledDevice.DeviceStatus status, String companyId) {
        return deviceRepository.findByStatusAndCompanyId(status, companyId);
    }

    @Transactional
    public InstalledDevice create(InstalledDeviceDTO dto, String companyId) {
        if (deviceRepository.existsBySerialNumberAndCompanyId(dto.getSerialNumber(), companyId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Bu seri numarası zaten kayıtlı: " + dto.getSerialNumber());
        }

        InstalledDevice device = InstalledDevice.builder()
                .serialNumber(dto.getSerialNumber())
                .companyId(companyId)
                .stockId(dto.getStockId())
                .stockName(dto.getStockName())
                .saleId(dto.getSaleId())
                .customerName(dto.getCustomerName())
                .customerPhone(dto.getCustomerPhone())
                .customerEmail(dto.getCustomerEmail())
                .customerAddress(dto.getCustomerAddress())
                .installationDate(dto.getInstallationDate())
                .warrantyStartDate(dto.getWarrantyStartDate())
                .warrantyEndDate(dto.getWarrantyEndDate())
                .warrantyType(dto.getWarrantyType())
                .status(dto.getStatus())
                .location(dto.getLocation())
                .notes(dto.getNotes())
                .build();

        device = deviceRepository.save(device);

        historyRepository.save(DeviceHistory.builder()
                .installedDeviceId(device.getId())
                .actionType(DeviceHistory.ActionType.INSTALLATION)
                .description("Cihaz sisteme kaydedildi - S/N: " + device.getSerialNumber())
                .performedBy("System")
                .build());

        return device;
    }

    @Transactional
    public InstalledDevice update(Long id, InstalledDeviceDTO dto, String companyId) {
        InstalledDevice device = findById(id, companyId);
        InstalledDevice.DeviceStatus oldStatus = device.getStatus();

        device.setStockId(dto.getStockId());
        device.setStockName(dto.getStockName());
        device.setSaleId(dto.getSaleId());
        device.setCustomerName(dto.getCustomerName());
        device.setCustomerPhone(dto.getCustomerPhone());
        device.setCustomerEmail(dto.getCustomerEmail());
        device.setCustomerAddress(dto.getCustomerAddress());
        device.setInstallationDate(dto.getInstallationDate());
        device.setWarrantyStartDate(dto.getWarrantyStartDate());
        device.setWarrantyEndDate(dto.getWarrantyEndDate());
        device.setWarrantyType(dto.getWarrantyType());
        device.setStatus(dto.getStatus());
        device.setLocation(dto.getLocation());
        device.setNotes(dto.getNotes());

        device = deviceRepository.save(device);

        if (oldStatus != dto.getStatus()) {
            historyRepository.save(DeviceHistory.builder()
                    .installedDeviceId(device.getId())
                    .actionType(DeviceHistory.ActionType.STATUS_CHANGE)
                    .description("Durum değişikliği: " + oldStatus + " → " + dto.getStatus())
                    .performedBy("System")
                    .build());
        }

        return device;
    }

    @Transactional
    public void delete(Long id, String companyId) {
        findById(id, companyId); // verify ownership
        deviceRepository.deleteById(id);
    }

    public List<DeviceHistory> getDeviceHistory(Long deviceId) {
        return historyRepository.findByInstalledDeviceIdOrderByPerformedDateDesc(deviceId);
    }

    @Transactional
    public DeviceHistory addHistory(Long deviceId, DeviceHistory history, String companyId) {
        findById(deviceId, companyId); // validate exists and owned
        history.setInstalledDeviceId(deviceId);
        return historyRepository.save(history);
    }
}
