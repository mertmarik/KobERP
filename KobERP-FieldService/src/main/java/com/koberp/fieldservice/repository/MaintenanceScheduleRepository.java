package com.koberp.fieldservice.repository;

import com.koberp.fieldservice.entity.MaintenanceSchedule;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface MaintenanceScheduleRepository extends JpaRepository<MaintenanceSchedule, Long> {

    List<MaintenanceSchedule> findByInstalledDeviceId(Long installedDeviceId);

    List<MaintenanceSchedule> findByStatus(MaintenanceSchedule.ScheduleStatus status);

    List<MaintenanceSchedule> findByAssignedTechnicianId(Long technicianId);

    List<MaintenanceSchedule> findByScheduledDateBetween(LocalDate start, LocalDate end);

    List<MaintenanceSchedule> findByScheduledDateBeforeAndStatus(LocalDate date, MaintenanceSchedule.ScheduleStatus status);
}
