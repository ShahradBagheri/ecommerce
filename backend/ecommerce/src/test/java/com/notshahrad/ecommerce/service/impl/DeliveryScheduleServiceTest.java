package com.notshahrad.ecommerce.service.impl;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.notshahrad.ecommerce.dto.delivery.DeliveryScheduleDto;
import com.notshahrad.ecommerce.dto.delivery.DeliveryScheduleDto.*;
import com.notshahrad.ecommerce.entity.DeliverySchedule;
import com.notshahrad.ecommerce.entity.Order;
import com.notshahrad.ecommerce.repository.DeliveryScheduleRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class DeliveryScheduleServiceTest {
    private final DeliveryScheduleRepository repository = mock(DeliveryScheduleRepository.class);
    // Saturday at 10:30 in Tehran.
    private final Clock clock = Clock.fixed(Instant.parse("2026-12-19T07:00:00Z"), ZoneId.of("Asia/Tehran"));
    private final DeliveryScheduleService service = new DeliveryScheduleService(repository,
            new ObjectMapper().findAndRegisterModules(), clock, 30);
    private final LocalDate today = LocalDate.of(2026, 12, 19);
    private final Slot morning = new Slot(LocalTime.of(9,0), LocalTime.of(10,0));
    private final Slot afternoon = new Slot(LocalTime.of(12,0), LocalTime.of(14,0));
    private final Slot evening = new Slot(LocalTime.of(16,0), LocalTime.of(18,0));

    @BeforeEach
    void repositoryPersistsSchedule() {
        when(repository.saveAndFlush(any())).thenAnswer(invocation -> {
            DeliverySchedule saved = invocation.getArgument(0);
            when(repository.findById(1L)).thenReturn(Optional.of(saved));
            return saved;
        });
    }

    @Test
    void startsClosedAndRepeatsWithOverridesAndExpiredSlotsRemoved() {
        assertThat(service.availability().dates()).isEmpty();
        service.update(schedule(List.of(morning, afternoon), List.of(
                new DateOverride(today.plusDays(7), false, List.of()),
                new DateOverride(today.plusDays(14), true, List.of(evening)),
                new DateOverride(today.plusDays(1), true, List.of(morning)))));
        var dates = service.availability().dates();
        assertThat(dates).extracting(AvailableDate::date).containsExactly(today, today.plusDays(1),
                today.plusDays(14), today.plusDays(21), today.plusDays(28));
        assertThat(dates.get(0).slots()).extracting(AvailableSlot::start).containsExactly(afternoon.start());
        assertThat(dates.get(2).slots()).extracting(AvailableSlot::start).containsExactly(evening.start());
        assertThat(dates.get(0).slots().get(0).expiresAt()).isEqualTo(Instant.parse("2026-12-19T08:30:00Z"));
    }

    @Test
    void validatesLocationAndCurrentAvailabilityAndSnapshotsSelection() {
        service.update(schedule(List.of(morning, afternoon), List.of()));
        Order order = new Order();
        var latitude = new BigDecimal("35.68923456");
        var longitude = new BigDecimal("51.389");
        assertThatThrownBy(() -> service.applySelection(order, null, longitude, today, afternoon.start(), afternoon.end()))
                .hasMessageContaining("location");
        assertThatThrownBy(() -> service.applySelection(order, new BigDecimal("91"), longitude, today, afternoon.start(), afternoon.end()))
                .hasMessageContaining("location");
        for (LocalDate unavailable : List.of(today.minusDays(1), today.plusDays(1), today.plusDays(35))) {
            assertThatThrownBy(() -> service.applySelection(order, latitude, longitude, unavailable, afternoon.start(), afternoon.end()))
                    .hasMessageContaining("no longer available");
        }
        assertThatThrownBy(() -> service.applySelection(order, latitude, longitude, today, morning.start(), morning.end()))
                .hasMessageContaining("no longer available");
        service.applySelection(order, latitude, longitude, today, afternoon.start(), afternoon.end());
        service.update(schedule(List.of(evening), List.of()));
        assertThat(order.getDeliveryLatitude()).isEqualByComparingTo("35.689235");
        assertThat(order.getDeliveryDate()).isEqualTo(today);
        assertThat(order.getDeliveryStart()).isEqualTo(afternoon.start());
        assertThat(order.getDeliveryEnd()).isEqualTo(afternoon.end());
        assertThat(order.getDeliveryTimezone()).isEqualTo("Asia/Tehran");
        assertThatThrownBy(() -> service.applySelection(new Order(), latitude, longitude, today, afternoon.start(), afternoon.end()))
                .hasMessageContaining("no longer available");
    }

    @Test
    void rejectsOverlapsEmptyEnabledDaysAndDuplicateOverrides() {
        assertThatThrownBy(() -> service.update(schedule(List.of(), List.of()))).hasMessageContaining("at least one");
        assertThatThrownBy(() -> service.update(schedule(List.of(afternoon, new Slot(LocalTime.of(13,0), LocalTime.of(15,0))), List.of())))
                .hasMessageContaining("overlap");
        assertThatThrownBy(() -> service.update(schedule(List.of(afternoon), List.of(
                new DateOverride(today, false, List.of()), new DateOverride(today, true, List.of(evening))))))
                .hasMessageContaining("unique");
        verify(repository, never()).saveAndFlush(any());
    }

    private DeliveryScheduleDto schedule(List<Slot> slots, List<DateOverride> overrides) {
        return new DeliveryScheduleDto(Arrays.stream(DayOfWeek.values()).map(day ->
                new WeeklyDay(day, day == DayOfWeek.SATURDAY, day == DayOfWeek.SATURDAY ? slots : List.of())).toList(), overrides);
    }
}
