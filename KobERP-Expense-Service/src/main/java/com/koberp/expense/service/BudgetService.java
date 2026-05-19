package com.koberp.expense.service;

import com.koberp.expense.dto.BudgetLimitRequest;
import com.koberp.expense.dto.BudgetLimitResponse;
import com.koberp.expense.entity.BudgetLimit;
import com.koberp.expense.entity.ExpenseReport;
import com.koberp.expense.exception.BudgetExceededException;
import com.koberp.expense.exception.ResourceNotFoundException;
import com.koberp.expense.repository.BudgetLimitRepository;
import com.koberp.expense.repository.ExpenseReportRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BudgetService {

    private final BudgetLimitRepository budgetLimitRepository;
    private final ExpenseReportRepository reportRepository;

    @Transactional
    public BudgetLimitResponse createBudgetLimit(BudgetLimitRequest request, String createdBy, String companyId) {
        BudgetLimit limit = new BudgetLimit();
        limit.setCompanyId(companyId);
        limit.setTargetType(request.getTargetType());
        limit.setTargetId(request.getTargetId());
        limit.setTargetName(request.getTargetName());
        limit.setMonthlyLimit(request.getMonthlyLimit());
        limit.setYearlyLimit(request.getYearlyLimit());
        limit.setCurrency(request.getCurrency() != null ? request.getCurrency() : "TL");
        limit.setIsActive(true);
        limit.setCreatedBy(createdBy);
        limit.setUpdatedBy(createdBy);

        // Calculate current spending
        updateSpentAmounts(limit);

        BudgetLimit saved = budgetLimitRepository.save(limit);
        return mapToResponse(saved);
    }

    @Transactional
    public BudgetLimitResponse updateBudgetLimit(Long id, BudgetLimitRequest request, String updatedBy, String companyId) {
        BudgetLimit limit = budgetLimitRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Bütçe limiti bulunamadı: " + id));

        limit.setTargetType(request.getTargetType());
        limit.setTargetId(request.getTargetId());
        limit.setTargetName(request.getTargetName());
        limit.setMonthlyLimit(request.getMonthlyLimit());
        limit.setYearlyLimit(request.getYearlyLimit());
        limit.setCurrency(request.getCurrency());
        limit.setUpdatedBy(updatedBy);

        updateSpentAmounts(limit);

        BudgetLimit saved = budgetLimitRepository.save(limit);
        return mapToResponse(saved);
    }

    @Transactional
    public void deleteBudgetLimit(Long id, String companyId) {
        BudgetLimit limit = budgetLimitRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Bütçe limiti bulunamadı: " + id));
        budgetLimitRepository.delete(limit);
    }

    @Transactional
    public List<BudgetLimitResponse> getAllBudgetLimits(String companyId) {
        List<BudgetLimit> limits = budgetLimitRepository.findByIsActiveTrueAndCompanyIdOrderByTargetTypeAscTargetNameAsc(companyId);
        limits.forEach(this::updateSpentAmounts);
        budgetLimitRepository.saveAll(limits);
        return limits.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    public BudgetLimitResponse getBudgetLimitById(Long id, String companyId) {
        BudgetLimit limit = budgetLimitRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Bütçe limiti bulunamadı: " + id));
        updateSpentAmounts(limit);
        return mapToResponse(limit);
    }

    public void validateBudgetOnSubmission(ExpenseReport report) {
        // Check employee budget
        checkBudget("EMPLOYEE", report.getEmployeeId(), report.getTotalAmount());
        // Check department budget
        if (report.getDepartmentId() != null) {
            checkBudget("DEPARTMENT", report.getDepartmentId(), report.getTotalAmount());
        }
        // Check project budget
        if (report.getProjectId() != null) {
            checkBudget("PROJECT", report.getProjectId(), report.getTotalAmount());
        }
    }

    private void checkBudget(String targetType, String targetId, BigDecimal amount) {
        List<BudgetLimit> limits = budgetLimitRepository.findByTargetTypeAndTargetIdAndIsActiveTrue(targetType, targetId);
        if (!limits.isEmpty()) {
            BudgetLimit limit = limits.get(0);
            updateSpentAmounts(limit);

            BigDecimal projectedMonthly = limit.getCurrentMonthSpent().add(amount);
            if (projectedMonthly.compareTo(limit.getMonthlyLimit()) > 0) {
                throw new BudgetExceededException(String.format(
                        "%s bütçe limiti aşılacak! Mevcut: %s TL, Limit: %s TL, Talep: %s TL",
                        limit.getTargetName() != null ? limit.getTargetName() : targetId,
                        limit.getCurrentMonthSpent(), limit.getMonthlyLimit(), amount));
            }

            if (limit.getYearlyLimit() != null) {
                BigDecimal projectedYearly = limit.getCurrentYearSpent().add(amount);
                if (projectedYearly.compareTo(limit.getYearlyLimit()) > 0) {
                    throw new BudgetExceededException(String.format(
                            "%s yıllık bütçe limiti aşılacak! Mevcut: %s TL, Limit: %s TL",
                            limit.getTargetName() != null ? limit.getTargetName() : targetId,
                            limit.getCurrentYearSpent(), limit.getYearlyLimit()));
                }
            }
        }
    }

    private void updateSpentAmounts(BudgetLimit limit) {
        LocalDate monthStart = LocalDate.now().withDayOfMonth(1);
        int year = LocalDate.now().getYear();

        BigDecimal monthlySpent = switch (limit.getTargetType()) {
            case "EMPLOYEE" -> reportRepository.getEmployeeMonthlySpent(limit.getTargetId(), monthStart);
            case "DEPARTMENT" -> reportRepository.getDepartmentMonthlySpent(limit.getTargetId(), monthStart);
            case "PROJECT" -> reportRepository.getProjectMonthlySpent(limit.getTargetId(), monthStart);
            default -> BigDecimal.ZERO;
        };

        BigDecimal yearlySpent = switch (limit.getTargetType()) {
            case "EMPLOYEE" -> reportRepository.getEmployeeYearlySpent(limit.getTargetId(), year);
            case "DEPARTMENT" -> reportRepository.getDepartmentYearlySpent(limit.getTargetId(), year);
            case "PROJECT" -> reportRepository.getProjectYearlySpent(limit.getTargetId(), year);
            default -> BigDecimal.ZERO;
        };

        limit.setCurrentMonthSpent(monthlySpent != null ? monthlySpent : BigDecimal.ZERO);
        limit.setCurrentYearSpent(yearlySpent != null ? yearlySpent : BigDecimal.ZERO);
    }

    private BudgetLimitResponse mapToResponse(BudgetLimit limit) {
        BudgetLimitResponse r = new BudgetLimitResponse();
        r.setId(limit.getId());
        r.setTargetType(limit.getTargetType());
        r.setTargetId(limit.getTargetId());
        r.setTargetName(limit.getTargetName());
        r.setMonthlyLimit(limit.getMonthlyLimit());
        r.setYearlyLimit(limit.getYearlyLimit());
        r.setCurrentMonthSpent(limit.getCurrentMonthSpent());
        r.setCurrentYearSpent(limit.getCurrentYearSpent());
        r.setRemainingMonthly(limit.getMonthlyLimit().subtract(
                limit.getCurrentMonthSpent() != null ? limit.getCurrentMonthSpent() : BigDecimal.ZERO));
        if (limit.getYearlyLimit() != null) {
            r.setRemainingYearly(limit.getYearlyLimit().subtract(
                    limit.getCurrentYearSpent() != null ? limit.getCurrentYearSpent() : BigDecimal.ZERO));
        }
        r.setCurrency(limit.getCurrency());
        r.setIsActive(limit.getIsActive());
        r.setCreatedAt(limit.getCreatedAt());
        r.setUpdatedAt(limit.getUpdatedAt());
        return r;
    }
}
