package com.koberp.qualityservice.service;

import com.koberp.qualityservice.dto.*;
import com.koberp.qualityservice.entity.DofRecord;
import com.koberp.qualityservice.entity.DofTask;
import com.koberp.qualityservice.entity.enums.*;
import com.koberp.qualityservice.exception.InvalidStatusTransitionException;
import com.koberp.qualityservice.exception.ResourceNotFoundException;
import com.koberp.qualityservice.repository.DofRecordRepository;
import com.koberp.qualityservice.repository.DofTaskRepository;
import com.koberp.qualityservice.repository.QmsDocumentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.Year;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class DofService {

    private final DofRecordRepository dofRecordRepository;
    private final DofTaskRepository dofTaskRepository;
    private final QmsDocumentRepository documentRepository;

    // ─── DÖF RECORD OPERATIONS ─────────────────────────────────────────────────

    @Transactional
    public DofRecordResponse createDof(DofRecordRequest request, String userId, String companyId) {
        String dofNo = generateDofNo();

        DofRecord record = DofRecord.builder()
                .dofNo(dofNo)
                .companyId(companyId)
                .title(request.getTitle())
                .description(request.getDescription())
                .dofType(request.getDofType())
                .sourceType(request.getSourceType())
                .severity(request.getSeverity())
                .status(DofStatus.ACIK)
                .detectedBy(request.getDetectedBy())
                .detectedAt(request.getDetectedAt())
                .department(request.getDepartment())
                .reportedBy(userId)
                .targetDate(request.getTargetDate())
                .createdBy(userId)
                .build();

        record = dofRecordRepository.save(record);
        log.info("DÖF created: {}", dofNo);
        return toResponse(record);
    }

    public List<DofRecordResponse> getDofs(DofStatus status, DofSeverity severity,
                                           DofType dofType, String department, String search, String companyId) {
        return dofRecordRepository.findByFiltersAndCompanyId(status, severity, dofType, department, search, companyId)
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public DofRecordResponse getDof(Long id, String companyId) {
        return toResponse(findById(id, companyId));
    }

    @Transactional
    public DofRecordResponse updateDof(Long id, DofRecordRequest request, String companyId) {
        DofRecord record = findById(id, companyId);

        record.setTitle(request.getTitle());
        record.setDescription(request.getDescription());
        record.setDofType(request.getDofType());
        record.setSourceType(request.getSourceType());
        record.setSeverity(request.getSeverity());
        record.setDepartment(request.getDepartment());
        if (request.getDetectedBy() != null) record.setDetectedBy(request.getDetectedBy());
        if (request.getDetectedAt() != null) record.setDetectedAt(request.getDetectedAt());
        if (request.getTargetDate() != null) record.setTargetDate(request.getTargetDate());

        record = dofRecordRepository.save(record);
        return toResponse(record);
    }

    @Transactional
    public DofRecordResponse updateStatus(Long id, DofStatusUpdateRequest request, String userId, String companyId) {
        DofRecord record = findById(id, companyId);
        DofStatus current = record.getStatus();
        DofStatus target = request.getStatus();

        validateDofStatusTransition(current, target);

        // For KAPALI, closure report is required
        if (target == DofStatus.KAPALI) {
            if (request.getClosureReport() == null || request.getClosureReport().isBlank()) {
                throw new IllegalArgumentException("KAPALI durumuna geçiş için kapatma raporu zorunludur");
            }
            record.setClosureReport(request.getClosureReport());
            record.setClosedDate(LocalDate.now());
            record.setClosedBy(userId);
        }

        // Update analysis fields if provided
        if (request.getRootCauseAnalysis() != null) record.setRootCauseAnalysis(request.getRootCauseAnalysis());
        if (request.getCorrectiveAction() != null) record.setCorrectiveAction(request.getCorrectiveAction());
        if (request.getPreventiveAction() != null) record.setPreventiveAction(request.getPreventiveAction());

        record.setStatus(target);
        record = dofRecordRepository.save(record);
        log.info("DÖF {} status changed: {} -> {}", record.getDofNo(), current, target);
        return toResponse(record);
    }

    @Transactional
    public void deleteDof(Long id, String companyId) {
        DofRecord record = findById(id, companyId);
        dofRecordRepository.delete(record);
        log.info("DÖF soft deleted: {}", record.getDofNo());
    }

    // ─── TASK OPERATIONS ────────────────────────────────────────────────────────

    @Transactional
    public DofTaskResponse addTask(Long dofId, DofTaskRequest request, String userId, String companyId) {
        DofRecord record = findById(dofId, companyId);

        DofTask task = DofTask.builder()
                .dofRecord(record)
                .title(request.getTitle())
                .description(request.getDescription())
                .assignedTo(request.getAssignedTo())
                .assignedBy(userId)
                .status(TaskStatus.BEKLIYOR)
                .dueDate(request.getDueDate())
                .notes(request.getNotes())
                .build();

        task = dofTaskRepository.save(task);
        log.info("Task added to DÖF {}: {}", record.getDofNo(), task.getTitle());
        return toTaskResponse(task);
    }

    public List<DofTaskResponse> getTasks(Long dofId, String companyId) {
        findById(dofId, companyId); // validate DÖF exists and is owned
        return dofTaskRepository.findByDofRecordId(dofId)
                .stream()
                .map(this::toTaskResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public DofTaskResponse updateTask(Long dofId, Long taskId, DofTaskRequest request, String companyId) {
        findById(dofId, companyId); // validate ownership
        DofTask task = findTaskById(dofId, taskId);

        if (request.getTitle() != null) task.setTitle(request.getTitle());
        if (request.getDescription() != null) task.setDescription(request.getDescription());
        if (request.getAssignedTo() != null) task.setAssignedTo(request.getAssignedTo());
        if (request.getDueDate() != null) task.setDueDate(request.getDueDate());
        if (request.getNotes() != null) task.setNotes(request.getNotes());

        task = dofTaskRepository.save(task);
        return toTaskResponse(task);
    }

    @Transactional
    public DofTaskResponse completeTask(Long dofId, Long taskId, String userId, String companyId) {
        findById(dofId, companyId); // validate ownership
        DofTask task = findTaskById(dofId, taskId);
        task.setStatus(TaskStatus.TAMAMLANDI);
        task.setCompletedDate(LocalDate.now());
        task = dofTaskRepository.save(task);
        log.info("Task completed: {} on DÖF {}", taskId, dofId);
        return toTaskResponse(task);
    }

    @Transactional
    public void deleteTask(Long dofId, Long taskId, String companyId) {
        findById(dofId, companyId); // validate ownership
        DofTask task = findTaskById(dofId, taskId);
        dofTaskRepository.delete(task);
    }

    // ─── STATS ─────────────────────────────────────────────────────────────────

    public QmsStatsResponse getStats() {
        return QmsStatsResponse.builder()
                .dofAcik(dofRecordRepository.countByStatus(DofStatus.ACIK))
                .dofAnaliz(dofRecordRepository.countByStatus(DofStatus.ANALIZ))
                .dofAksiyon(dofRecordRepository.countByStatus(DofStatus.AKSIYON))
                .dofKapali(dofRecordRepository.countByStatus(DofStatus.KAPALI))
                .dofKritik(dofRecordRepository.countBySeverity(DofSeverity.KRITIK))
                .dofYuksek(dofRecordRepository.countBySeverity(DofSeverity.YUKSEK))
                .dofOrta(dofRecordRepository.countBySeverity(DofSeverity.ORTA))
                .dofDusuk(dofRecordRepository.countBySeverity(DofSeverity.DUSUK))
                .docTaslak(documentRepository.countByStatus(DocumentStatus.TASLAK))
                .docAktif(documentRepository.countByStatus(DocumentStatus.AKTIF))
                .docRevize(documentRepository.countByStatus(DocumentStatus.REVIZE))
                .docArsiv(documentRepository.countByStatus(DocumentStatus.ARSIV))
                .docTotal(documentRepository.count())
                .build();
    }

    // ─── PRIVATE HELPERS ────────────────────────────────────────────────────────

    private DofRecord findById(Long id, String companyId) {
        return dofRecordRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("DÖF kaydı bulunamadı: ID=" + id));
    }

    private DofTask findTaskById(Long dofId, Long taskId) {
        DofTask task = dofTaskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Görev bulunamadı: ID=" + taskId));
        if (!task.getDofRecord().getId().equals(dofId)) {
            throw new ResourceNotFoundException("Görev bu DÖF kaydına ait değil");
        }
        return task;
    }

    private void validateDofStatusTransition(DofStatus from, DofStatus to) {
        boolean valid = switch (from) {
            case ACIK -> to == DofStatus.ANALIZ;
            case ANALIZ -> to == DofStatus.AKSIYON;
            case AKSIYON -> to == DofStatus.KAPALI;
            case KAPALI -> false;
        };
        if (!valid) {
            throw new InvalidStatusTransitionException(
                    "Geçersiz DÖF durum geçişi: " + from + " -> " + to);
        }
    }

    private String generateDofNo() {
        String year = String.valueOf(Year.now().getValue());
        Integer maxSeq = dofRecordRepository.findMaxSequenceForYear(year);
        int nextSeq = (maxSeq == null ? 0 : maxSeq) + 1;
        return String.format("DOF-%s-%04d", year, nextSeq);
    }

    private DofRecordResponse toResponse(DofRecord record) {
        DofRecordResponse r = new DofRecordResponse();
        r.setId(record.getId());
        r.setDofNo(record.getDofNo());
        r.setTitle(record.getTitle());
        r.setDescription(record.getDescription());
        r.setDofType(record.getDofType());
        r.setSourceType(record.getSourceType());
        r.setSeverity(record.getSeverity());
        r.setStatus(record.getStatus());
        r.setDetectedBy(record.getDetectedBy());
        r.setDetectedAt(record.getDetectedAt());
        r.setDepartment(record.getDepartment());
        r.setReportedBy(record.getReportedBy());
        r.setRootCauseAnalysis(record.getRootCauseAnalysis());
        r.setCorrectiveAction(record.getCorrectiveAction());
        r.setPreventiveAction(record.getPreventiveAction());
        r.setClosureReport(record.getClosureReport());
        r.setTargetDate(record.getTargetDate());
        r.setClosedDate(record.getClosedDate());
        r.setClosedBy(record.getClosedBy());
        r.setCreatedBy(record.getCreatedBy());
        r.setCreatedAt(record.getCreatedAt());
        r.setUpdatedAt(record.getUpdatedAt());

        if (record.getTasks() != null) {
            r.setTasks(record.getTasks().stream().map(this::toTaskResponse).collect(Collectors.toList()));
        }
        return r;
    }

    private DofTaskResponse toTaskResponse(DofTask task) {
        DofTaskResponse r = new DofTaskResponse();
        r.setId(task.getId());
        r.setDofRecordId(task.getDofRecord().getId());
        r.setTitle(task.getTitle());
        r.setDescription(task.getDescription());
        r.setAssignedTo(task.getAssignedTo());
        r.setAssignedBy(task.getAssignedBy());
        r.setStatus(task.getStatus());
        r.setDueDate(task.getDueDate());
        r.setCompletedDate(task.getCompletedDate());
        r.setNotes(task.getNotes());
        r.setCreatedAt(task.getCreatedAt());
        r.setUpdatedAt(task.getUpdatedAt());
        return r;
    }
}
