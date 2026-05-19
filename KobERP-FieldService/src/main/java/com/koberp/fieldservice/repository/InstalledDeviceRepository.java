package com.koberp.fieldservice.repository;

import com.koberp.fieldservice.entity.InstalledDevice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface InstalledDeviceRepository extends JpaRepository<InstalledDevice, Long> {

    Optional<InstalledDevice> findBySerialNumber(String serialNumber);
    Optional<InstalledDevice> findByIdAndCompanyId(Long id, String companyId);

    List<InstalledDevice> findByCustomerNameContainingIgnoreCase(String customerName);
    List<InstalledDevice> findByCustomerNameContainingIgnoreCaseAndCompanyId(String customerName, String companyId);

    List<InstalledDevice> findByStatus(InstalledDevice.DeviceStatus status);
    List<InstalledDevice> findByStatusAndCompanyId(InstalledDevice.DeviceStatus status, String companyId);

    List<InstalledDevice> findAllByCompanyId(String companyId);

    List<InstalledDevice> findByStockId(Long stockId);

    List<InstalledDevice> findBySaleId(Long saleId);

    boolean existsBySerialNumber(String serialNumber);

    boolean existsBySerialNumberAndCompanyId(String serialNumber, String companyId);
}
