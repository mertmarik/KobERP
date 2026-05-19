package com.koberp.projectservice.controller;

import com.koberp.projectservice.dto.TeamMemberRequest;
import com.koberp.projectservice.dto.TeamMemberResponse;
import com.koberp.projectservice.service.TeamMemberService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/projects/{projectId}/team")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Tag(name = "Ekip Yönetimi", description = "Proje ekip üyesi yönetimi API'leri")
public class TeamMemberController {

    private final TeamMemberService teamMemberService;

    @GetMapping
    @Operation(summary = "Proje ekibini listele")
    public ResponseEntity<List<TeamMemberResponse>> getTeamMembers(@PathVariable Long projectId) {
        return ResponseEntity.ok(teamMemberService.getTeamMembers(projectId));
    }

    @PostMapping
    @Operation(summary = "Projeye ekip üyesi ekle")
    public ResponseEntity<TeamMemberResponse> addTeamMember(
            @PathVariable Long projectId,
            @Valid @RequestBody TeamMemberRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(teamMemberService.addTeamMember(projectId, request));
    }

    @DeleteMapping("/{memberId}")
    @Operation(summary = "Ekip üyesini projeden çıkar")
    public ResponseEntity<Void> removeTeamMember(@PathVariable Long projectId, @PathVariable Long memberId) {
        teamMemberService.removeTeamMember(memberId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/refresh")
    @Operation(summary = "Ekip üyelerini Employee Service'ten yeniden senkronize et",
            description = "Eski 'Çalışan #X' / hourlyCost=0 gibi eksik kayıtları düzeltmek için kullanılır")
    public ResponseEntity<java.util.Map<String, Object>> refreshTeamMembers(@PathVariable Long projectId) {
        int updated = teamMemberService.refreshAllTeamMembers(projectId);
        return ResponseEntity.ok(java.util.Map.of(
                "projectId", projectId,
                "updatedCount", updated
        ));
    }
}
