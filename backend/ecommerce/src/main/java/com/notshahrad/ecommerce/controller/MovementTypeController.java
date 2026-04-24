package com.notshahrad.ecommerce.controller;

import com.notshahrad.ecommerce.dto.movementtype.MovementTypeMapper;
import com.notshahrad.ecommerce.dto.movementtype.MovementTypeResponse;
import com.notshahrad.ecommerce.entity.MovementType;
import com.notshahrad.ecommerce.service.MovementTypeService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/movement-type")
public class MovementTypeController {

    private final MovementTypeService movementTypeService;
    private final MovementTypeMapper movementTypeMapper;

    @Autowired
    public MovementTypeController(MovementTypeService movementTypeService,
                                  MovementTypeMapper movementTypeMapper) {
        this.movementTypeService = movementTypeService;
        this.movementTypeMapper = movementTypeMapper;
    }

    @GetMapping("/all")
    public ResponseEntity<List<MovementTypeResponse>> loadAll() {
        List<MovementTypeResponse> movementTypeResponses = movementTypeService.findAll().stream()
                .map(movementTypeMapper::movementTypeToMovementTypeResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok().body(movementTypeResponses);
    }

    @GetMapping("/{id}")
    public ResponseEntity<MovementTypeResponse> loadById(@PathVariable Long id) {
        MovementType movementType = movementTypeService.findById(id).orElseThrow();
        MovementTypeResponse movementTypeResponse = movementTypeMapper.movementTypeToMovementTypeResponse(movementType);
        return ResponseEntity.ok().body(movementTypeResponse);
    }
}
