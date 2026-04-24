package com.notshahrad.ecommerce.controller;

import com.notshahrad.ecommerce.dto.unit.UnitMapper;
import com.notshahrad.ecommerce.dto.unit.UnitResponse;
import com.notshahrad.ecommerce.entity.Unit;
import com.notshahrad.ecommerce.service.UnitService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/unit")
public class UnitController {

    private final UnitService unitService;
    private final UnitMapper unitMapper;

    @Autowired
    public UnitController(UnitService unitService,
                          UnitMapper unitMapper) {
        this.unitService = unitService;
        this.unitMapper = unitMapper;
    }

    @GetMapping("/all")
    public ResponseEntity<List<UnitResponse>> loadAll() {
        List<UnitResponse> unitResponses = unitService.findAll().stream()
                .map(unitMapper::unitToUnitResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok().body(unitResponses);
    }

    @GetMapping("/{id}")
    public ResponseEntity<UnitResponse> loadById(@PathVariable Long id) {
        Unit unit = unitService.findById(id).orElseThrow();
        UnitResponse unitResponse = unitMapper.unitToUnitResponse(unit);
        return ResponseEntity.ok().body(unitResponse);
    }
}
