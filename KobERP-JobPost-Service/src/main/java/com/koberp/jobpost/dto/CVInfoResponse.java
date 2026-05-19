package com.koberp.jobpost.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CVInfoResponse {
    private String fileName;
    private Long size;
    private String contentType;
    private String uploadDate;
}
