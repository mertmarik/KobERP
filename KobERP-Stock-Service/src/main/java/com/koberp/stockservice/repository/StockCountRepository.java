package com.koberp.stockservice.repository;

import com.koberp.stockservice.entity.StockCount;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface StockCountRepository extends JpaRepository<StockCount, Long>, JpaSpecificationExecutor<StockCount> {

    @Query("SELECT COALESCE(MAX(CAST(SUBSTRING(sc.countNo, 10) AS int)), 0) FROM StockCount sc WHERE sc.countNo LIKE :prefix")
    int findMaxSequenceByPrefix(String prefix);

    Optional<StockCount> findByIdAndCompanyId(Long id, String companyId);

    List<StockCount> findByCompanyId(String companyId);
}
