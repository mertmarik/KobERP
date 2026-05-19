package com.koberp.user.controller;

import com.koberp.common.exception.ApiException;
import com.koberp.user.dto.CompanyDto;
import com.koberp.user.dto.CreateCompanyRequest;
import com.koberp.user.entity.Company;
import com.koberp.user.repository.CompanyRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/admin/companies")
@RequiredArgsConstructor
@Tag(name = "Admin Companies", description = "Şirket yönetimi")
public class CompanyController {

    @Value("${admin.secret-key:koberp-admin-2024}")
    private String adminSecretKey;

    private final CompanyRepository companyRepository;

    @GetMapping
    @Operation(summary = "Tüm şirketleri listele")
    public ResponseEntity<List<CompanyDto>> listCompanies(
            @RequestHeader(value = "X-Admin-Key", required = false) String adminKey) {
        requireAdminKey(adminKey);
        List<CompanyDto> companies = companyRepository.findAll().stream()
                .map(c -> CompanyDto.builder()
                        .id(c.getId())
                        .name(c.getName())
                        .createdAt(c.getCreatedAt() != null ? c.getCreatedAt().toString() : null)
                        .build())
                .collect(Collectors.toList());
        return ResponseEntity.ok(companies);
    }

    @PostMapping
    @Operation(summary = "Yeni şirket oluştur")
    public ResponseEntity<CompanyDto> createCompany(
            @Valid @RequestBody CreateCompanyRequest request,
            @RequestHeader(value = "X-Admin-Key", required = false) String adminKey) {
        requireAdminKey(adminKey);
        if (companyRepository.existsById(request.getId())) {
            throw new ApiException(409, "Bu ID ile şirket zaten mevcut: " + request.getId());
        }
        Company company = Company.builder()
                .id(request.getId())
                .name(request.getName())
                .build();
        company = companyRepository.save(company);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(CompanyDto.builder()
                        .id(company.getId())
                        .name(company.getName())
                        .createdAt(company.getCreatedAt() != null ? company.getCreatedAt().toString() : null)
                        .build());
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Şirketi sil")
    public ResponseEntity<Void> deleteCompany(
            @PathVariable String id,
            @RequestHeader(value = "X-Admin-Key", required = false) String adminKey) {
        requireAdminKey(adminKey);
        if (!companyRepository.existsById(id)) {
            throw new ApiException(404, "Şirket bulunamadı: " + id);
        }
        companyRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    private void requireAdminKey(String adminKey) {
        if (adminKey == null || !adminKey.equals(adminSecretKey)) {
            throw new ApiException(403, "Geçersiz admin anahtarı");
        }
    }
}
