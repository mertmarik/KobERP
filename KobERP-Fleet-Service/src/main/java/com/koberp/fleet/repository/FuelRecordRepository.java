package com.koberp.fleet.repository;

import com.koberp.fleet.entity.FuelRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface FuelRecordRepository extends JpaRepository<FuelRecord, Long> {

    List<FuelRecord> findByVehicleIdOrderByFuelDateDesc(Long vehicleId);

    Optional<FuelRecord> findByIdAndCompanyId(Long id, String companyId);

    @Query("SELECT f FROM FuelRecord f WHERE " +
           "f.companyId = :companyId AND " +
           "(:vehicleId IS NULL OR f.vehicleId = :vehicleId) AND " +
           "(:fuelType IS NULL OR :fuelType = '' OR f.fuelType = :fuelType) AND " +
           "(:startDate IS NULL OR f.fuelDate >= :startDate) AND " +
           "(:endDate IS NULL OR f.fuelDate <= :endDate) " +
           "ORDER BY f.fuelDate DESC")
    List<FuelRecord> findByFilters(@Param("companyId") String companyId,
                                   @Param("vehicleId") Long vehicleId,
                                   @Param("fuelType") String fuelType,
                                   @Param("startDate") LocalDate startDate,
                                   @Param("endDate") LocalDate endDate);

    @Query("SELECT COALESCE(SUM(f.totalCost), 0) FROM FuelRecord f WHERE f.vehicleId = :vehicleId " +
           "AND (:startDate IS NULL OR f.fuelDate >= :startDate) " +
           "AND (:endDate IS NULL OR f.fuelDate <= :endDate)")
    BigDecimal sumCostByVehicleId(@Param("vehicleId") Long vehicleId,
                                  @Param("startDate") LocalDate startDate,
                                  @Param("endDate") LocalDate endDate);

    @Query("SELECT COALESCE(SUM(f.liters), 0) FROM FuelRecord f WHERE f.vehicleId = :vehicleId " +
           "AND (:startDate IS NULL OR f.fuelDate >= :startDate) " +
           "AND (:endDate IS NULL OR f.fuelDate <= :endDate)")
    BigDecimal sumLitersByVehicleId(@Param("vehicleId") Long vehicleId,
                                    @Param("startDate") LocalDate startDate,
                                    @Param("endDate") LocalDate endDate);

    @Query("SELECT COALESCE(SUM(f.totalCost), 0) FROM FuelRecord f WHERE " +
           "f.fuelDate >= :startDate AND f.fuelDate <= :endDate")
    BigDecimal sumTotalCostByDateRange(@Param("startDate") LocalDate startDate,
                                       @Param("endDate") LocalDate endDate);

    @Query("SELECT COALESCE(SUM(f.totalCost), 0) FROM FuelRecord f WHERE " +
           "f.companyId = :companyId AND f.fuelDate >= :startDate AND f.fuelDate <= :endDate")
    BigDecimal sumTotalCostByCompanyAndDateRange(@Param("companyId") String companyId,
                                                  @Param("startDate") LocalDate startDate,
                                                  @Param("endDate") LocalDate endDate);
}
