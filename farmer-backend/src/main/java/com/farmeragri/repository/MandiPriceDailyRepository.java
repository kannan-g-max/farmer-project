package com.farmeragri.repository;

import com.farmeragri.entity.MandiPriceDaily;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface MandiPriceDailyRepository extends JpaRepository<MandiPriceDaily, Long> {

    Optional<MandiPriceDaily> findByStateIgnoreCaseAndDistrictIgnoreCaseAndMarketIgnoreCaseAndCommodityIgnoreCaseAndVarietyIgnoreCaseAndGradeIgnoreCaseAndArrivalDate(
            String state, String district, String market, String commodity, String variety, String grade,
            LocalDate arrivalDate);

    @Query("select max(p.arrivalDate) from MandiPriceDaily p "
            + "where lower(p.state) = lower(:state) and lower(p.district) = lower(:district) "
            + "and lower(p.commodity) = lower(:commodity) and p.arrivalDate between :fromDate and :toDate")
    LocalDate findLatestDistrictDate(@Param("state") String state,
                                     @Param("district") String district,
                                     @Param("commodity") String commodity,
                                     @Param("fromDate") LocalDate fromDate,
                                     @Param("toDate") LocalDate toDate);

    List<MandiPriceDaily> findByStateIgnoreCaseAndDistrictIgnoreCaseAndCommodityIgnoreCaseAndArrivalDate(
            String state, String district, String commodity, LocalDate arrivalDate);

    @Query("select max(p.arrivalDate) from MandiPriceDaily p "
            + "where lower(p.state) = lower(:state) and lower(p.commodity) = lower(:commodity)")
    LocalDate findLatestStateDate(@Param("state") String state, @Param("commodity") String commodity);

    List<MandiPriceDaily> findByStateIgnoreCaseAndCommodityIgnoreCaseAndArrivalDate(
            String state, String commodity, LocalDate arrivalDate);

    @Query("select distinct p.commodity from MandiPriceDaily p "
            + "where lower(p.state) = lower(:state) order by p.commodity")
    List<String> findDistinctCommoditiesByState(@Param("state") String state);

    @Query("select distinct p.commodity from MandiPriceDaily p order by p.commodity")
    List<String> findDistinctCommodities();
}