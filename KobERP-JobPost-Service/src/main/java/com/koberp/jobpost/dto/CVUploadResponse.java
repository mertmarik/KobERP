package com.koberp.jobpost.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CVUploadResponse {
    private String fileName;
    private String message;
    private Long size;
    private String contentType;
}
