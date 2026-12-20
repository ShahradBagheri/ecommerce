package com.notshahrad.ecommerce.controller.admin;

import com.notshahrad.ecommerce.dto.movementtype.MovementTypeMapper;
import com.notshahrad.ecommerce.dto.movementtype.MovementTypeResponse;
import com.notshahrad.ecommerce.dto.movementtype.SaveMovementTypeRequest;
import com.notshahrad.ecommerce.dto.movementtype.UpdateMovementTypeRequest;
import com.notshahrad.ecommerce.entity.MovementType;
import com.notshahrad.ecommerce.service.MovementTypeService;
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
@RequestMapping("/admin/movement-type")
public class AdminMovementTypeController {

    private final MovementTypeService movementTypeService;
    private final MovementTypeMapper movementTypeMapper;
    private final AdminDelete adminDelete;

    @Autowired
    public AdminMovementTypeController(MovementTypeService movementTypeService,
                                       MovementTypeMapper movementTypeMapper, AdminDelete adminDelete) {
        this.adminDelete = adminDelete;
        this.movementTypeService = movementTypeService;
        this.movementTypeMapper = movementTypeMapper;
    }

    @PostMapping("/save")
    public ResponseEntity<MovementTypeResponse> saveMovementType(@RequestBody SaveMovementTypeRequest request) {
        var movementType = movementTypeMapper.saveMovementTypeRequestToMovementType(request);
        var result = movementTypeService.save(movementType);
        return ResponseEntity.status(HttpStatus.CREATED).body(movementTypeMapper.movementTypeToMovementTypeResponse(result));
    }

    @PutMapping("/update")
    public ResponseEntity<MovementTypeResponse> updateMovementType(@RequestBody UpdateMovementTypeRequest request) {
        var movementType = movementTypeMapper.updateMovementTypeRequestToMovementType(request);
        var result = movementTypeService.update(movementType);
        return ResponseEntity.ok().body(movementTypeMapper.movementTypeToMovementTypeResponse(result));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMovementType(@PathVariable Long id) {
        adminDelete.run(AdminDelete.RecordType.MOVEMENT_TYPE, id, () -> movementTypeService.deleteById(id));
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }
}
