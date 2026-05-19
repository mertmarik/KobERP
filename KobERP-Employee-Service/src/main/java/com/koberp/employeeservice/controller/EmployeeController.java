package com.koberp.employeeservice.controller;

import com.koberp.employeeservice.dto.EmployeeRequest;
import com.koberp.employeeservice.dto.EmployeeResponse;
import com.koberp.employeeservice.dto.StatsResponse;
import com.koberp.employeeservice.dto.StatusUpdateRequest;
import com.koberp.employeeservice.service.EmployeeService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/employees")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Tag(name = "Employee Management", description = "APIs for managing employee records")
@SecurityRequirement(name = "bearerAuth")
@Slf4j
public class EmployeeController {
    
    private static final String DEFAULT_COMPANY = "default";
    private final EmployeeService employeeService;
    
    @GetMapping
    @Operation(summary = "Get all employees", description = "Retrieve a list of all employees in the system")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Successfully retrieved employees",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = EmployeeResponse.class))),
        @ApiResponse(responseCode = "401", description = "Unauthorized - Invalid or missing JWT token", content = @Content)
    })
    public ResponseEntity<List<EmployeeResponse>> getAllEmployees(
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(employeeService.getAllEmployees(companyId));
    }
    
    @GetMapping("/{id}")
    @Operation(summary = "Get employee by ID", description = "Retrieve a specific employee by their ID")
    public ResponseEntity<EmployeeResponse> getEmployeeById(
            @Parameter(description = "Employee ID", required = true, example = "1") 
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(employeeService.getEmployeeById(id, companyId));
    }
    
    @PostMapping
    @Operation(summary = "Create new employee", description = "Create a new employee record")
    public ResponseEntity<EmployeeResponse> createEmployee(
            @Valid @RequestBody EmployeeRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        log.info("Received create employee request: {}", request);
        EmployeeResponse response = employeeService.createEmployee(request, companyId);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
    
    @PutMapping("/{id}")
    @Operation(summary = "Update employee", description = "Update an existing employee record")
    public ResponseEntity<EmployeeResponse> updateEmployee(
            @Parameter(description = "Employee ID", required = true, example = "1")
            @PathVariable Long id,
            @Valid @RequestBody EmployeeRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(employeeService.updateEmployee(id, request, companyId));
    }
    
    @DeleteMapping("/{id}")
    @Operation(summary = "Delete employee", description = "Soft delete an employee (marks as deleted)")
    public ResponseEntity<Void> deleteEmployee(
            @Parameter(description = "Employee ID", required = true, example = "1")
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        employeeService.deleteEmployee(id, companyId);
        return ResponseEntity.noContent().build();
    }
    
    @GetMapping("/search")
    @Operation(summary = "Search employees", description = "Search employees by name, email, department, or position")
    public ResponseEntity<List<EmployeeResponse>> searchEmployees(
            @Parameter(description = "Search query", required = true, example = "john")
            @RequestParam String q,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(employeeService.searchEmployees(q, companyId));
    }
    
    @GetMapping("/department/{departmentId}")
    @Operation(summary = "Get employees by department", description = "Retrieve all employees in a specific department")
    public ResponseEntity<List<EmployeeResponse>> getEmployeesByDepartment(
            @Parameter(description = "Department ID", required = true, example = "Engineering")
            @PathVariable String departmentId,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(employeeService.getEmployeesByDepartment(departmentId, companyId));
    }
    
    @GetMapping("/position/{position}")
    @Operation(summary = "Get employees by position", description = "Retrieve all employees with a specific position")
    @ApiResponse(responseCode = "200", description = "Successfully retrieved employees")
    public ResponseEntity<List<EmployeeResponse>> getEmployeesByPosition(
            @Parameter(description = "Position title", required = true, example = "Software Engineer")
            @PathVariable String position,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(employeeService.getEmployeesByPosition(position, companyId));
    }
    
    @GetMapping("/status/{status}")
    @Operation(summary = "Get employees by status", description = "Retrieve all employees with a specific status")
    @ApiResponse(responseCode = "200", description = "Successfully retrieved employees")
    public ResponseEntity<List<EmployeeResponse>> getEmployeesByStatus(
            @Parameter(description = "Employee status", required = true, example = "ACTIVE")
            @PathVariable String status,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(employeeService.getEmployeesByStatus(status, companyId));
    }
    
    @GetMapping("/stats")
    @Operation(summary = "Get employee statistics", description = "Retrieve aggregated statistics about employees")
    @ApiResponse(responseCode = "200", description = "Successfully retrieved statistics",
                content = @Content(mediaType = "application/json", schema = @Schema(implementation = StatsResponse.class)))
    public ResponseEntity<StatsResponse> getEmployeeStats(
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(employeeService.getEmployeeStats(companyId));
    }
    
    @GetMapping("/count")
    @Operation(summary = "Get employee count", description = "Get the total number of active employees")
    @ApiResponse(responseCode = "200", description = "Successfully retrieved count")
    public ResponseEntity<Long> getEmployeeCount() {
        return ResponseEntity.ok(employeeService.getEmployeeCount());
    }
    
    @GetMapping("/departments")
    @Operation(summary = "Get all departments", description = "Retrieve a list of all unique departments")
    @ApiResponse(responseCode = "200", description = "Successfully retrieved departments")
    public ResponseEntity<List<String>> getAllDepartments() {
        return ResponseEntity.ok(employeeService.getAllDepartments());
    }
    
    @GetMapping("/positions")
    @Operation(summary = "Get all positions", description = "Retrieve a list of all unique positions")
    @ApiResponse(responseCode = "200", description = "Successfully retrieved positions")
    public ResponseEntity<List<String>> getAllPositions() {
        return ResponseEntity.ok(employeeService.getAllPositions());
    }
    
    @PatchMapping("/{id}/status")
    @Operation(summary = "Update employee status", description = "Update the status of an employee")
    @ApiResponse(responseCode = "200", description = "Status updated successfully")
    public ResponseEntity<EmployeeResponse> updateEmployeeStatus(
            @Parameter(description = "Employee ID", required = true, example = "1")
            @PathVariable Long id,
            @Valid @RequestBody StatusUpdateRequest request) {
        return ResponseEntity.ok(employeeService.updateEmployeeStatus(id, request.getStatus()));
    }
    
    @PatchMapping("/{id}/activate")
    @Operation(summary = "Activate employee", description = "Activate an inactive employee")
    @ApiResponse(responseCode = "200", description = "Employee activated successfully")
    public ResponseEntity<EmployeeResponse> activateEmployee(
            @Parameter(description = "Employee ID", required = true, example = "1")
            @PathVariable Long id) {
        return ResponseEntity.ok(employeeService.activateEmployee(id));
    }
    
    @PatchMapping("/{id}/deactivate")
    @Operation(summary = "Deactivate employee", description = "Deactivate an active employee")
    @ApiResponse(responseCode = "200", description = "Employee deactivated successfully")
    public ResponseEntity<EmployeeResponse> deactivateEmployee(
            @Parameter(description = "Employee ID", required = true, example = "1")
            @PathVariable Long id) {
        return ResponseEntity.ok(employeeService.deactivateEmployee(id));
    }
    
    @PostMapping("/bulk")
    @Operation(summary = "Create bulk employees", description = "Create multiple employee records at once")
    @ApiResponse(responseCode = "201", description = "Employees created successfully")
    public ResponseEntity<List<EmployeeResponse>> createBulkEmployees(
            @Valid @RequestBody List<EmployeeRequest> requests,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(employeeService.createBulkEmployees(requests, companyId));
    }
    
    @DeleteMapping("/bulk")
    @Operation(summary = "Delete bulk employees", description = "Delete multiple employees at once (soft delete)")
    @ApiResponse(responseCode = "204", description = "Employees deleted successfully")
    public ResponseEntity<Void> deleteBulkEmployees(
            @RequestBody List<Long> ids,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        employeeService.deleteBulkEmployees(ids, companyId);
        return ResponseEntity.noContent().build();
    }
}
