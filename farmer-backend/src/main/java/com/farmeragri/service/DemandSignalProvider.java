package com.farmeragri.service;

import java.math.BigDecimal;

public interface DemandSignalProvider {
    BigDecimal demandAdjustment(Long cropId, String district, BigDecimal quantityKg);
}