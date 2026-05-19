package com.koberp.fieldservice.service;

import com.koberp.fieldservice.dto.ServiceTicketDTO;
import com.koberp.fieldservice.dto.TicketCommentDTO;
import com.koberp.fieldservice.entity.*;
import com.koberp.fieldservice.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.atomic.AtomicLong;

@Service
@RequiredArgsConstructor
@Slf4j
public class ServiceTicketService {

    private final ServiceTicketRepository ticketRepository;
    private final TicketCommentRepository commentRepository;
    private final SlaConfigRepository slaConfigRepository;
    private final InstalledDeviceRepository deviceRepository;
    private final RestTemplate restTemplate;

    private static final AtomicLong ticketCounter = new AtomicLong(System.currentTimeMillis() % 100000);

    @Value("${services.ai.url}")
    private String aiServiceUrl;

    public List<ServiceTicket> findAll(String companyId) {
        return ticketRepository.findAllByCompanyId(companyId);
    }

    public ServiceTicket findById(Long id, String companyId) {
        return ticketRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new RuntimeException("Ticket bulunamadı: " + id));
    }

    public ServiceTicket findByTicketNo(String ticketNo) {
        return ticketRepository.findByTicketNo(ticketNo)
                .orElseThrow(() -> new RuntimeException("Ticket bulunamadı: " + ticketNo));
    }

    public List<ServiceTicket> findByStatus(ServiceTicket.TicketStatus status, String companyId) {
        return ticketRepository.findByStatusAndCompanyId(status, companyId);
    }

    public List<ServiceTicket> findByTechnician(Long technicianId, String companyId) {
        return ticketRepository.findByAssignedTechnicianIdAndCompanyId(technicianId, companyId);
    }

    public List<ServiceTicket> findByDevice(Long deviceId, String companyId) {
        return ticketRepository.findByInstalledDeviceIdAndCompanyId(deviceId, companyId);
    }

    @Transactional
    public ServiceTicket create(ServiceTicketDTO dto, String companyId) {
        String ticketNo = "TKT-" + String.format("%06d", ticketCounter.incrementAndGet());

        ServiceTicket ticket = ServiceTicket.builder()
                .ticketNo(ticketNo)
                .companyId(companyId)
                .installedDeviceId(dto.getInstalledDeviceId())
                .serialNumber(dto.getSerialNumber())
                .customerName(dto.getCustomerName())
                .customerPhone(dto.getCustomerPhone())
                .customerEmail(dto.getCustomerEmail())
                .channel(dto.getChannel())
                .category(dto.getCategory())
                .priority(dto.getPriority())
                .status(ServiceTicket.TicketStatus.OPEN)
                .subject(dto.getSubject())
                .description(dto.getDescription())
                .assignedTechnicianId(dto.getAssignedTechnicianId())
                .assignedTechnicianName(dto.getAssignedTechnicianName())
                .build();

        // Calculate SLA deadline
        slaConfigRepository.findByCategoryAndPriorityAndIsActive(
                dto.getCategory(), dto.getPriority(), true)
                .ifPresent(sla -> ticket.setSlaDeadline(
                        LocalDateTime.now().plusHours(sla.getResolutionTimeHours())));

        // AI classification
        try {
            String aiResult = classifyWithAI(dto.getSubject(), dto.getDescription());
            ticket.setAiClassification(aiResult);
        } catch (Exception e) {
            log.warn("AI sınıflandırma başarısız: {}", e.getMessage());
        }

        return ticketRepository.save(ticket);
    }

    @Transactional
    public ServiceTicket update(Long id, ServiceTicketDTO dto, String companyId) {
        ServiceTicket ticket = findById(id, companyId);

        ticket.setInstalledDeviceId(dto.getInstalledDeviceId());
        ticket.setSerialNumber(dto.getSerialNumber());
        ticket.setCustomerName(dto.getCustomerName());
        ticket.setCustomerPhone(dto.getCustomerPhone());
        ticket.setCustomerEmail(dto.getCustomerEmail());
        ticket.setChannel(dto.getChannel());
        ticket.setCategory(dto.getCategory());
        ticket.setPriority(dto.getPriority());
        ticket.setSubject(dto.getSubject());
        ticket.setDescription(dto.getDescription());
        ticket.setAssignedTechnicianId(dto.getAssignedTechnicianId());
        ticket.setAssignedTechnicianName(dto.getAssignedTechnicianName());

        return ticketRepository.save(ticket);
    }

    @Transactional
    public ServiceTicket updateStatus(Long id, ServiceTicket.TicketStatus newStatus, String companyId) {
        ServiceTicket ticket = findById(id, companyId);
        ticket.setStatus(newStatus);

        if (newStatus == ServiceTicket.TicketStatus.RESOLVED) {
            ticket.setResolvedAt(LocalDateTime.now());
        } else if (newStatus == ServiceTicket.TicketStatus.CLOSED) {
            ticket.setClosedAt(LocalDateTime.now());
            if (ticket.getResolvedAt() == null) {
                ticket.setResolvedAt(LocalDateTime.now());
            }
        }

        return ticketRepository.save(ticket);
    }

    @Transactional
    public ServiceTicket assignTechnician(Long id, Long technicianId, String technicianName, String companyId) {
        ServiceTicket ticket = findById(id, companyId);
        ticket.setAssignedTechnicianId(technicianId);
        ticket.setAssignedTechnicianName(technicianName);
        if (ticket.getStatus() == ServiceTicket.TicketStatus.OPEN) {
            ticket.setStatus(ServiceTicket.TicketStatus.IN_PROGRESS);
        }
        return ticketRepository.save(ticket);
    }

    @Transactional
    public void delete(Long id, String companyId) {
        findById(id, companyId); // verify ownership
        ticketRepository.deleteById(id);
    }

    // --- Comments ---

    public List<TicketComment> getComments(Long ticketId) {
        return commentRepository.findByTicketIdOrderByCreatedAtDesc(ticketId);
    }

    @Transactional
    public TicketComment addComment(TicketCommentDTO dto, String companyId) {
        findById(dto.getTicketId(), companyId); // validate ticket exists and belongs to company
        TicketComment comment = TicketComment.builder()
                .ticketId(dto.getTicketId())
                .authorName(dto.getAuthorName())
                .authorRole(dto.getAuthorRole())
                .comment(dto.getComment())
                .isInternal(dto.isInternal())
                .build();
        return commentRepository.save(comment);
    }

    // --- SLA Config ---

    public List<SlaConfig> getAllSlaConfigs() {
        return slaConfigRepository.findAll();
    }

    @Transactional
    public SlaConfig saveSlaConfig(SlaConfig config) {
        return slaConfigRepository.save(config);
    }

    @Transactional
    public void deleteSlaConfig(Long id) {
        slaConfigRepository.deleteById(id);
    }

    // --- Dashboard Stats ---

    public Map<String, Object> getDashboardStats(String companyId) {
        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalTickets", ticketRepository.findAllByCompanyId(companyId).size());
        stats.put("openTickets", ticketRepository.countByStatusAndCompanyId(ServiceTicket.TicketStatus.OPEN, companyId));
        stats.put("inProgressTickets", ticketRepository.countByStatusAndCompanyId(ServiceTicket.TicketStatus.IN_PROGRESS, companyId));
        stats.put("resolvedTickets", ticketRepository.countByStatusAndCompanyId(ServiceTicket.TicketStatus.RESOLVED, companyId));
        stats.put("closedTickets", ticketRepository.countByStatusAndCompanyId(ServiceTicket.TicketStatus.CLOSED, companyId));
        stats.put("categoryBreakdown", ticketRepository.countByCategoryAndCompanyId(companyId));
        stats.put("priorityBreakdown", ticketRepository.countOpenByPriorityAndCompanyId(companyId));

        // SLA breach count
        long slaBreached = ticketRepository.findAllByCompanyId(companyId).stream()
                .filter(t -> t.getSlaDeadline() != null
                        && t.getSlaDeadline().isBefore(LocalDateTime.now())
                        && t.getStatus() != ServiceTicket.TicketStatus.RESOLVED
                        && t.getStatus() != ServiceTicket.TicketStatus.CLOSED)
                .count();
        stats.put("slaBreached", slaBreached);

        return stats;
    }

    // --- AI Classification ---

    private String classifyWithAI(String subject, String description) {
        try {
            Map<String, String> requestBody = new HashMap<>();
            requestBody.put("subject", subject);
            requestBody.put("description", description != null ? description : "");

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            HttpEntity<Map<String, String>> entity = new HttpEntity<>(requestBody, headers);

            ResponseEntity<Map> response = restTemplate.exchange(
                    aiServiceUrl + "/analyze/ticket-classify",
                    HttpMethod.POST,
                    entity,
                    Map.class);

            if (response.getBody() != null && response.getBody().containsKey("classification")) {
                return response.getBody().get("classification").toString();
            }
        } catch (Exception e) {
            log.warn("AI servisine bağlanılamadı: {}", e.getMessage());
        }
        return null;
    }
}
