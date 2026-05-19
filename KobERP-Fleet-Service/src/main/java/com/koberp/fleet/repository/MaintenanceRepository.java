package com.koberp.fleet.repository;

import com.koberp.fleet.entity.MaintenanceRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface MaintenanceRepository extends JpaRepository<MaintenanceRecord, Long> {

    List<MaintenanceRecord> findByVehicleIdOrderByMaintenanceDateDesc(Long vehicleId);

    Optional<MaintenanceRecord> findByIdAndCompanyId(Long id, String companyId);

    @Query("SELECT m FROM MaintenanceRecord m WHERE " +
           "m.companyId = :companyId AND " +
           "(:vehicleId IS NULL OR m.vehicleId = :vehicleId) AND " +
           "(:type IS NULL OR :type = '' OR m.maintenanceType = :type) AND " +
           "(:startDate IS NULL OR m.maintenanceDate >= :startDate) AND " +
           "(:endDate IS NULL OR m.maintenanceDate <= :endDate) " +
           "ORDER BY m.maintenanceDate DESC")
    List<MaintenanceRecord> findByFilters(@Param("companyId") String companyId,
                                          @Param("vehicleId") Long vehicleId,
                                          @Param("type") String type,
                                          @Param("startDate") LocalDate startDate,
                                          @Param("endDate") LocalDate endDate);

    @Query("SELECT COALESCE(SUM(m.cost), 0) FROM MaintenanceRecord m WHERE m.vehicleId = :vehicleId " +
           "AND (:startDate IS NULL OR m.maintenanceDate >= :startDate) " +
           "AND (:endDate IS NULL OR m.maintenanceDate <= :endDate)")
    BigDecimal sumCostByVehicleId(@Param("vehicleId") Long vehicleId,
                                  @Param("startDate") LocalDate startDate,
                                  @Param("endDate") LocalDate endDate);

    @Query("SELECT COALESCE(SUM(m.cost), 0) FROM MaintenanceRecord m WHERE " +
           "m.companyId = :companyId AND m.maintenanceDate >= :startDate AND m.maintenanceDate <= :endDate")
    BigDecimal sumTotalCostByCompanyAndDateRange(@Param("companyId") String companyId,
                                                  @Param("startDate") LocalDate startDate,
                                                  @Param("endDate") LocalDate endDate);
}
