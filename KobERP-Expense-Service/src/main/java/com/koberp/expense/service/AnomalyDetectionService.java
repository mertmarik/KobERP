package com.koberp.expense.service;

import com.koberp.expense.dto.AnomalyFlag;
import com.koberp.expense.entity.AnomalyRule;
import com.koberp.expense.entity.ExpenseItem;
import com.koberp.expense.entity.ExpenseReport;
import com.koberp.expense.repository.AnomalyRuleRepository;
import com.koberp.expense.repository.ExpenseItemRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class AnomalyDetectionService {

    private final AnomalyRuleRepository anomalyRuleRepository;
    private final ExpenseItemRepository expenseItemRepository;

    public List<AnomalyFlag> checkForAnomalies(ExpenseReport report) {
        List<AnomalyFlag> flags = new ArrayList<>();

        if (report.getItems() == null) return flags;

        for (ExpenseItem item : report.getItems()) {
            // 1. Check against anomaly rules (max amount threshold)
            Optional<AnomalyRule> ruleOpt = anomalyRuleRepository.findByCategoryAndIsActiveTrue(item.getCategory());
            if (ruleOpt.isPresent()) {
                AnomalyRule rule = ruleOpt.get();
                if (item.getAmount().compareTo(rule.getMaxAmount()) > 0) {
                    AnomalyFlag flag = new AnomalyFlag();
                    flag.setSeverity("CRITICAL");
                    flag.setCategory(item.getCategory());
                    flag.setAmount(item.getAmount());
                    flag.setThreshold(rule.getMaxAmount());
                    flag.setDescription(String.format(
                            "Anormal Harcama Tutarı: %s kategorisinde %s TL harcama yapılmış. Maksimum eşik: %s TL",
                            item.getCategory(), item.getAmount(), rule.getMaxAmount()));
                    flags.add(flag);
                }
            }

            // 2. Check against category average (>3x average = warning)
            BigDecimal avg = expenseItemRepository.getAverageAmountByCategory(item.getCategory());
            if (avg != null && avg.compareTo(BigDecimal.ZERO) > 0) {
                BigDecimal threshold = avg.multiply(BigDecimal.valueOf(3));
                if (item.getAmount().compareTo(threshold) > 0) {
                    AnomalyFlag flag = new AnomalyFlag();
                    flag.setSeverity("WARNING");
                    flag.setCategory(item.getCategory());
                    flag.setAmount(item.getAmount());
                    flag.setThreshold(avg);
                    flag.setDescription(String.format(
                            "Ortalamanın üzerinde harcama: %s kategorisinde %s TL (ortalama: %s TL)",
                            item.getCategory(), item.getAmount(), avg.setScale(2, java.math.RoundingMode.HALF_UP)));
                    flags.add(flag);
                }
            }

            // 3. Check for duplicate receipts (same vendor + date + amount)
            if (item.getVendorName() != null && item.getDate() != null) {
                List<ExpenseItem> duplicates = expenseItemRepository.findDuplicates(
                        item.getVendorName(), item.getDate(), item.getAmount(), report.getEmployeeId());
                if (!duplicates.isEmpty()) {
                    // Exclude items from the same report
                    long otherReportDuplicates = duplicates.stream()
                            .filter(d -> !d.getExpenseReport().getId().equals(report.getId()))
                            .count();
                    if (otherReportDuplicates > 0) {
                        AnomalyFlag flag = new AnomalyFlag();
                        flag.setSeverity("CRITICAL");
                        flag.setCategory(item.getCategory());
                        flag.setAmount(item.getAmount());
                        flag.setDescription(String.format(
                                "Mükerrer fiş tespit edildi: %s - %s tarihinde %s TL (%d kez)",
                                item.getVendorName(), item.getDate(), item.getAmount(), otherReportDuplicates + 1));
                        flags.add(flag);
                    }
                }
            }
        }

        return flags;
    }
}
