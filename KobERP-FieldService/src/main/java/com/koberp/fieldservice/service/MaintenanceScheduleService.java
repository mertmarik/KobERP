package com.koberp.fieldservice.service;

import com.koberp.fieldservice.dto.MaintenanceScheduleDTO;
import com.koberp.fieldservice.entity.InstalledDevice;
import com.koberp.fieldservice.entity.MaintenanceSchedule;
import com.koberp.fieldservice.repository.InstalledDeviceRepository;
import com.koberp.fieldservice.repository.MaintenanceScheduleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class MaintenanceScheduleService {

    private final MaintenanceScheduleRepository scheduleRepository;
    private final InstalledDeviceRepository deviceRepository;

    public List<MaintenanceSchedule> findAll() {
        return scheduleRepository.findAll();
    }

    public MaintenanceSchedule findById(Long id) {
        return scheduleRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Bakım planı bulunamadı: " + id));
    }

    public List<MaintenanceSchedule> findByDevice(Long deviceId) {
        return scheduleRepository.findByInstalledDeviceId(deviceId);
    }

    public List<MaintenanceSchedule> findByTechnician(Long technicianId) {
        return scheduleRepository.findByAssignedTechnicianId(technicianId);
    }

    public List<MaintenanceSchedule> findByDateRange(LocalDate start, LocalDate end) {
        return scheduleRepository.findByScheduledDateBetween(start, end);
    }

    public List<MaintenanceSchedule> findOverdue() {
        return scheduleRepository.findByScheduledDateBeforeAndStatus(
                LocalDate.now(), MaintenanceSchedule.ScheduleStatus.PLANNED);
    }

    @Transactional
    public MaintenanceSchedule create(MaintenanceScheduleDTO dto, String companyId) {
        InstalledDevice device = deviceRepository.findById(dto.getInstalledDeviceId())
                .orElseThrow(() -> new RuntimeException("Cihaz bulunamadı: " + dto.getInstalledDeviceId()));

        MaintenanceSchedule schedule = MaintenanceSchedule.builder()
                .installedDeviceId(dto.getInstalledDeviceId())
                .deviceSerialNumber(device.getSerialNumber())
                .customerName(device.getCustomerName())
                .companyId(companyId)
                .scheduledDate(dto.getScheduledDate())
                .maintenanceType(dto.getMaintenanceType())
                .status(dto.getStatus() != null ? dto.getStatus() : MaintenanceSchedule.ScheduleStatus.PLANNED)
                .assignedTechnicianId(dto.getAssignedTechnicianId())
                .assignedTechnicianName(dto.getAssignedTechnicianName())
                .notes(dto.getNotes())
                .build();

        return scheduleRepository.save(schedule);
    }

    @Transactional
    public MaintenanceSchedule update(Long id, MaintenanceScheduleDTO dto) {
        MaintenanceSchedule schedule = findById(id);

        schedule.setScheduledDate(dto.getScheduledDate());
        schedule.setMaintenanceType(dto.getMaintenanceType());
        schedule.setStatus(dto.getStatus());
        schedule.setAssignedTechnicianId(dto.getAssignedTechnicianId());
        schedule.setAssignedTechnicianName(dto.getAssignedTechnicianName());
        schedule.setNotes(dto.getNotes());
        schedule.setCompletedDate(dto.getCompletedDate());

        return scheduleRepository.save(schedule);
    }

    @Transactional
    public MaintenanceSchedule complete(Long id) {
        MaintenanceSchedule schedule = findById(id);
        schedule.setStatus(MaintenanceSchedule.ScheduleStatus.COMPLETED);
        schedule.setCompletedDate(LocalDate.now());
        return scheduleRepository.save(schedule);
    }

    @Transactional
    public void delete(Long id) {
        scheduleRepository.deleteById(id);
    }
}
