package com.notshahrad.ecommerce.controller.admin;

import com.notshahrad.ecommerce.dto.unit.SaveUnitRequest;
import com.notshahrad.ecommerce.dto.unit.UnitMapper;
import com.notshahrad.ecommerce.dto.unit.UnitResponse;
import com.notshahrad.ecommerce.dto.unit.UpdateUnitRequest;
import com.notshahrad.ecommerce.service.UnitService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@PreAuthorize("hasRole('ADMIN')")
@RequestMapping("/admin/unit")
public class AdminUnitController {

    private final UnitService unitService;
    private final UnitMapper unitMapper;
    private final AdminDelete adminDelete;

    @Autowired
    public AdminUnitController(UnitService unitService,
                               UnitMapper unitMapper, AdminDelete adminDelete) {
        this.adminDelete = adminDelete;
        this.unitService = unitService;
        this.unitMapper = unitMapper;
    }

    @PostMapping("/save")
    public ResponseEntity<UnitResponse> saveUnit(@RequestBody SaveUnitRequest request) {
        var unit = unitService.save(unitMapper.saveUnitRequestToUnit(request));
        return ResponseEntity.ok().body(unitMapper.unitToUnitResponse(unit));
    }

    @PutMapping("/update")
    public ResponseEntity<UnitResponse> updateUnit(@RequestBody UpdateUnitRequest request) {
        var unit = unitService.update(unitMapper.updateUnitRequestToUnit(request));
        return ResponseEntity.ok().body(unitMapper.unitToUnitResponse(unit));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUnit(@PathVariable Long id) {
        adminDelete.run(AdminDelete.RecordType.UNIT, id, () -> unitService.deleteById(id));
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }
}
