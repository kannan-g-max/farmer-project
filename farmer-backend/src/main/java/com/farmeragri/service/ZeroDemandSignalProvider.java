package com.farmeragri.service;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
public class ZeroDemandSignalProvider implements DemandSignalProvider {
    @Override
    public BigDecimal demandAdjustment(Long cropId, String district, BigDecimal quantityKg) {
        return BigDecimal.ZERO;
    }
}