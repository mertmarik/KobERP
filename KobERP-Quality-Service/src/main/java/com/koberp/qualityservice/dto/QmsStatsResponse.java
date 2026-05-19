package com.koberp.qualityservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class QmsStatsResponse {

    // DÖF stats by status
    private long dofAcik;
    private long dofAnaliz;
    private long dofAksiyon;
    private long dofKapali;

    // DÖF stats by severity
    private long dofKritik;
    private long dofYuksek;
    private long dofOrta;
    private long dofDusuk;

    // Document stats
    private long docTaslak;
    private long docAktif;
    private long docRevize;
    private long docArsiv;
    private long docTotal;
}
