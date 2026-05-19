package com.koberp.fieldservice.repository;

import com.koberp.fieldservice.entity.DeviceHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DeviceHistoryRepository extends JpaRepository<DeviceHistory, Long> {

    List<DeviceHistory> findByInstalledDeviceIdOrderByPerformedDateDesc(Long installedDeviceId);
}
