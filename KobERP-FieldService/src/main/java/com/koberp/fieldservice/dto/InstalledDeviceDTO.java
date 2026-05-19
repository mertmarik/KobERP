package com.koberp.fieldservice.dto;

import com.koberp.fieldservice.entity.InstalledDevice;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InstalledDeviceDTO {

    private Long id;

    @NotBlank(message = "Seri numarası zorunludur")
    private String serialNumber;

    private Long stockId;
    private String stockName;
    private Long saleId;

    @NotBlank(message = "Müşteri adı zorunludur")
    private String customerName;
    private String customerPhone;
    private String customerEmail;
    private String customerAddress;

    private LocalDate installationDate;
    private LocalDate warrantyStartDate;
    private LocalDate warrantyEndDate;

    @NotNull(message = "Garanti tipi zorunludur")
    private InstalledDevice.WarrantyType warrantyType;

    @NotNull(message = "Durum zorunludur")
    private InstalledDevice.DeviceStatus status;

    private String location;
    private String notes;
}
