package com.koberp.fieldservice.repository;

import com.koberp.fieldservice.entity.ServiceTicket;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ServiceTicketRepository extends JpaRepository<ServiceTicket, Long> {

    Optional<ServiceTicket> findByTicketNo(String ticketNo);

    List<ServiceTicket> findByStatus(ServiceTicket.TicketStatus status);
    List<ServiceTicket> findByStatusAndCompanyId(ServiceTicket.TicketStatus status, String companyId);

    List<ServiceTicket> findByCategory(ServiceTicket.Category category);

    List<ServiceTicket> findByPriority(ServiceTicket.Priority priority);

    List<ServiceTicket> findByAssignedTechnicianId(Long technicianId);
    List<ServiceTicket> findByAssignedTechnicianIdAndCompanyId(Long technicianId, String companyId);

    List<ServiceTicket> findByInstalledDeviceId(Long deviceId);
    List<ServiceTicket> findByInstalledDeviceIdAndCompanyId(Long deviceId, String companyId);

    List<ServiceTicket> findAllByCompanyId(String companyId);
    Optional<ServiceTicket> findByIdAndCompanyId(Long id, String companyId);

    List<ServiceTicket> findByCustomerNameContainingIgnoreCase(String customerName);

    @Query("SELECT COUNT(t) FROM ServiceTicket t WHERE t.status = :status")
    long countByStatus(ServiceTicket.TicketStatus status);

    @Query("SELECT COUNT(t) FROM ServiceTicket t WHERE t.status = :status AND t.companyId = :companyId")
    long countByStatusAndCompanyId(@Param("status") ServiceTicket.TicketStatus status, @Param("companyId") String companyId);

    @Query("SELECT t.category, COUNT(t) FROM ServiceTicket t GROUP BY t.category")
    List<Object[]> countByCategory();

    @Query("SELECT t.category, COUNT(t) FROM ServiceTicket t WHERE t.companyId = :companyId GROUP BY t.category")
    List<Object[]> countByCategoryAndCompanyId(@Param("companyId") String companyId);

    @Query("SELECT t.priority, COUNT(t) FROM ServiceTicket t WHERE t.status NOT IN ('RESOLVED', 'CLOSED') GROUP BY t.priority")
    List<Object[]> countOpenByPriority();

    @Query("SELECT t.priority, COUNT(t) FROM ServiceTicket t WHERE t.companyId = :companyId AND t.status NOT IN ('RESOLVED', 'CLOSED') GROUP BY t.priority")
    List<Object[]> countOpenByPriorityAndCompanyId(@Param("companyId") String companyId);
}
