package com.farmeragri.controller;

import com.farmeragri.dto.BenchmarkResponse;
import com.farmeragri.service.BenchmarkService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class PriceBenchmarkController {

    private final BenchmarkService benchmarkService;

    @GetMapping("/api/price/benchmark")
    public ResponseEntity<BenchmarkResponse> benchmark(@RequestParam Long cropId,
                                                       @RequestParam String district) {
        return ResponseEntity.ok(benchmarkService.getBenchmark(cropId, district));
    }
}