package com.koberp.production.service;

import com.koberp.production.dto.WorkstationRequest;
import com.koberp.production.dto.WorkstationResponse;
import com.koberp.production.entity.Workstation;
import com.koberp.production.exception.ResourceNotFoundException;
import com.koberp.production.repository.WorkstationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class WorkstationService {

    private final WorkstationRepository workstationRepository;

    @Transactional(readOnly = true)
    public List<WorkstationResponse> getAllActiveWorkstations(String companyId) {
        return workstationRepository.findByIsActiveTrueAndCompanyId(companyId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<WorkstationResponse> searchWorkstations(String search, String companyId) {
        if (search == null || search.isBlank()) {
            return getAllActiveWorkstations(companyId);
        }
        return workstationRepository.searchByNameOrCodeAndCompanyId(search, companyId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public WorkstationResponse getWorkstationById(Long id, String companyId) {
        Workstation ws = workstationRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Workstation not found with id: " + id));
        return mapToResponse(ws);
    }

    @Transactional
    public WorkstationResponse createWorkstation(WorkstationRequest request, String companyId) {
        Long maxId = workstationRepository.findMaxId();
        String code = String.format("IST-%04d", maxId + 1);

        Workstation ws = Workstation.builder()
                .code(code)
                .companyId(companyId)
                .name(request.getName())
                .description(request.getDescription())
                .dailyCapacity(request.getDailyCapacity())
                .hourlyRate(request.getHourlyRate())
                .isActive(request.getIsActive() != null ? request.getIsActive() : true)
                .build();

        ws = workstationRepository.save(ws);
        log.info("Created workstation: {}", ws.getCode());
        return mapToResponse(ws);
    }

    @Transactional
    public WorkstationResponse updateWorkstation(Long id, WorkstationRequest request, String companyId) {
        Workstation ws = workstationRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Workstation not found with id: " + id));

        ws.setName(request.getName());
        ws.setDescription(request.getDescription());
        ws.setDailyCapacity(request.getDailyCapacity());
        ws.setHourlyRate(request.getHourlyRate());
        if (request.getIsActive() != null) ws.setIsActive(request.getIsActive());

        ws = workstationRepository.save(ws);
        log.info("Updated workstation: {}", ws.getCode());
        return mapToResponse(ws);
    }

    @Transactional
    public void deleteWorkstation(Long id, String companyId) {
        Workstation ws = workstationRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Workstation not found with id: " + id));
        ws.setIsActive(false);
        workstationRepository.save(ws);
        log.info("Soft deleted workstation: {}", ws.getCode());
    }

    private WorkstationResponse mapToResponse(Workstation ws) {
        return WorkstationResponse.builder()
                .id(ws.getId())
                .code(ws.getCode())
                .name(ws.getName())
                .description(ws.getDescription())
                .dailyCapacity(ws.getDailyCapacity())
                .hourlyRate(ws.getHourlyRate())
                .isActive(ws.getIsActive())
                .createdAt(ws.getCreatedAt())
                .updatedAt(ws.getUpdatedAt())
                .build();
    }
}
