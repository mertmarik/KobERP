package com.koberp.fleet.repository;

import com.koberp.fleet.entity.Vehicle;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface VehicleRepository extends JpaRepository<Vehicle, Long> {

    Optional<Vehicle> findByPlateNumber(String plateNumber);

    Optional<Vehicle> findByIdAndCompanyId(Long id, String companyId);

    List<Vehicle> findAllByCompanyId(String companyId);

    long countByCompanyId(String companyId);

    long countByStatusAndCompanyId(String status, String companyId);

    List<Vehicle> findByStatusAndCompanyIdOrderByCreatedAtDesc(String status, String companyId);

    @Query("SELECT v FROM Vehicle v WHERE " +
           "v.companyId = :companyId AND " +
           "(:search IS NULL OR :search = '' OR " +
           " LOWER(v.plateNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(v.brand) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(v.model) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(v.assignedEmployeeName) LIKE LOWER(CONCAT('%', :search, '%'))) AND " +
           "(:status IS NULL OR :status = '' OR v.status = :status) " +
           "ORDER BY v.createdAt DESC")
    List<Vehicle> findByFilters(@Param("companyId") String companyId,
                                @Param("search") String search,
                                @Param("status") String status);

    @Query("SELECT v FROM Vehicle v WHERE " +
           "v.companyId = :companyId AND (" +
           "(v.trafficInsuranceExpiry IS NOT NULL AND v.trafficInsuranceExpiry <= :alertDate) OR " +
           "(v.kaskoExpiry IS NOT NULL AND v.kaskoExpiry <= :alertDate) OR " +
           "(v.inspectionExpiry IS NOT NULL AND v.inspectionExpiry <= :alertDate) OR " +
           "(v.nextMaintenanceDate IS NOT NULL AND v.nextMaintenanceDate <= :alertDate))")
    List<Vehicle> findVehiclesWithUpcomingAlerts(@Param("alertDate") LocalDate alertDate,
                                                  @Param("companyId") String companyId);

    long countByStatus(String status);
}
