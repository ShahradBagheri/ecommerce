package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.dto.unit.UnitMapper;
import com.notshahrad.ecommerce.entity.Unit;
import com.notshahrad.ecommerce.repository.UnitRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UnitServiceImplTest {

    @Mock
    private UnitRepository unitRepository;

    @Mock
    private UnitMapper unitMapper;

    private UnitServiceImpl unitService;

    @BeforeEach
    void setUp() {
        unitService = new UnitServiceImpl(unitRepository, unitMapper);
    }

    @Test
    void saveDelegatesToRepository() {
        Unit unit = new Unit();
        Unit saved = new Unit();
        when(unitRepository.save(unit)).thenReturn(saved);

        Unit result = unitService.save(unit);

        assertEquals(saved, result);
        verify(unitRepository).save(unit);
    }

    @Test
    void updateRequiresUnitId() {
        Unit unit = new Unit();

        assertThrows(IllegalArgumentException.class, () -> unitService.update(unit));
    }

    @Test
    void updateThrowsWhenUnitDoesNotExist() {
        Unit unit = new Unit();
        unit.setId(1L);
        when(unitRepository.findById(1L)).thenReturn(java.util.Optional.empty());

        assertThrows(IllegalArgumentException.class, () -> unitService.update(unit));
    }

    @Test
    void updateSavesExistingUnit() {
        Unit unit = new Unit();
        unit.setId(1L);
        when(unitRepository.findById(1L)).thenReturn(java.util.Optional.of(new Unit()));
        when(unitRepository.save(unit)).thenReturn(unit);

        Unit result = unitService.update(unit);

        assertEquals(unit, result);
        verify(unitRepository).save(unit);
    }
}
