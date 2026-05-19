package com.koberp.fieldservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TicketCommentDTO {

    private Long id;

    @NotNull(message = "Ticket ID zorunludur")
    private Long ticketId;

    @NotBlank(message = "Yazar adı zorunludur")
    private String authorName;
    private String authorRole;

    @NotBlank(message = "Yorum zorunludur")
    private String comment;

    private boolean isInternal;
}
