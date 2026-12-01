package com.farmeragri.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class MarketPriceScheduleRequest {
    private String refreshMode;
    private String dailyTime;
}
