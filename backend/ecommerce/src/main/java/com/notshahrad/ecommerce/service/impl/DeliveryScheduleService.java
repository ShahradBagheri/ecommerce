package com.notshahrad.ecommerce.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.notshahrad.ecommerce.dto.delivery.DeliveryScheduleDto;
import com.notshahrad.ecommerce.dto.delivery.DeliveryScheduleDto.*;
import com.notshahrad.ecommerce.entity.DeliverySchedule;
import com.notshahrad.ecommerce.entity.Order;
import com.notshahrad.ecommerce.repository.DeliveryScheduleRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.*;
import java.util.*;

@Service
public class DeliveryScheduleService {
    private final DeliveryScheduleRepository repository;
    private final ObjectMapper mapper;
    private final Clock clock;
    private final int bookingDays;

    @Autowired
    public DeliveryScheduleService(DeliveryScheduleRepository repository, ObjectMapper mapper,
            @Value("${delivery.timezone:Asia/Tehran}") String timezone,
            @Value("${delivery.booking-days:30}") int bookingDays) {
        this(repository, mapper, Clock.system(ZoneId.of(timezone)), bookingDays);
    }

    DeliveryScheduleService(DeliveryScheduleRepository repository, ObjectMapper mapper, Clock clock, int bookingDays) {
        if (bookingDays < 1 || bookingDays > 365) throw new IllegalArgumentException("Invalid delivery booking window");
        this.repository = repository;
        this.mapper = mapper;
        this.clock = clock;
        this.bookingDays = bookingDays;
    }

    public Settings settings() {
        return new Settings(clock.getZone().getId(), bookingDays, load());
    }

    public Settings update(DeliveryScheduleDto schedule) {
        validate(schedule);
        DeliverySchedule entity = new DeliverySchedule();
        try { entity.setScheduleJson(mapper.writeValueAsString(schedule)); }
        catch (JsonProcessingException e) { throw new IllegalStateException("Could not encode delivery schedule", e); }
        repository.saveAndFlush(entity);
        return new Settings(clock.getZone().getId(), bookingDays, schedule);
    }

    public Availability availability() {
        DeliveryScheduleDto schedule = load();
        ZonedDateTime now = ZonedDateTime.now(clock);
        List<AvailableDate> dates = new ArrayList<>();
        for (int i = 0; i < bookingDays; i++) {
            LocalDate date = now.toLocalDate().plusDays(i);
            List<AvailableSlot> slots = availableSlots(schedule, date, now);
            if (!slots.isEmpty()) dates.add(new AvailableDate(date, slots));
        }
        return new Availability(clock.getZone().getId(), dates);
    }

    public void applySelection(Order order, BigDecimal latitude, BigDecimal longitude, LocalDate date,
                               LocalTime start, LocalTime end) {
        if (!coordinate(latitude, 90) || !coordinate(longitude, 180)) {
            throw new IllegalArgumentException("A valid delivery location is required");
        }
        ZonedDateTime now = ZonedDateTime.now(clock);
        if (date == null || start == null || end == null || date.isBefore(now.toLocalDate())
                || !date.isBefore(now.toLocalDate().plusDays(bookingDays))
                || availableSlots(load(), date, now).stream().noneMatch(slot -> slot.start().equals(start) && slot.end().equals(end))) {
            throw new IllegalArgumentException("Delivery date or time slot is no longer available");
        }
        order.setDeliveryLatitude(latitude.setScale(6, RoundingMode.HALF_UP));
        order.setDeliveryLongitude(longitude.setScale(6, RoundingMode.HALF_UP));
        order.setDeliveryDate(date);
        order.setDeliveryStart(start);
        order.setDeliveryEnd(end);
        order.setDeliveryTimezone(clock.getZone().getId());
    }

    private boolean coordinate(BigDecimal value, int bound) {
        return value != null && value.abs().compareTo(BigDecimal.valueOf(bound)) <= 0;
    }

    private DeliveryScheduleDto load() {
        return repository.findById(1L).map(entity -> {
            try { return mapper.readValue(entity.getScheduleJson(), DeliveryScheduleDto.class); }
            catch (JsonProcessingException e) { throw new IllegalStateException("Could not read delivery schedule", e); }
        }).orElseGet(() -> new DeliveryScheduleDto(Arrays.stream(DayOfWeek.values())
                .map(day -> new WeeklyDay(day, false, List.of())).toList(), List.of()));
    }

    private List<AvailableSlot> availableSlots(DeliveryScheduleDto schedule, LocalDate date, ZonedDateTime now) {
        DateOverride override = schedule.overrides().stream().filter(day -> day.date().equals(date)).findFirst().orElse(null);
        WeeklyDay weekly = schedule.weekly().stream().filter(day -> day.weekday() == date.getDayOfWeek()).findFirst().orElseThrow();
        boolean enabled = override == null ? weekly.enabled() : override.enabled();
        if (!enabled) return List.of();
        List<Slot> slots = override == null ? weekly.slots() : override.slots();
        return slots.stream().sorted(Comparator.comparing(Slot::start))
                .filter(slot -> !clock.getZone().getRules().getValidOffsets(date.atTime(slot.start())).isEmpty()
                        && !clock.getZone().getRules().getValidOffsets(date.atTime(slot.end())).isEmpty())
                .map(slot -> new AvailableSlot(slot.start(), slot.end(), date.atTime(slot.start()).atZone(clock.getZone()).toInstant()))
                .filter(slot -> slot.expiresAt().isAfter(now.toInstant())).toList();
    }

    private void validate(DeliveryScheduleDto schedule) {
        if (schedule == null || schedule.weekly() == null || schedule.weekly().size() != 7 || schedule.overrides() == null) {
            throw new IllegalArgumentException("All seven weekdays and date overrides are required");
        }
        Set<DayOfWeek> weekdays = EnumSet.noneOf(DayOfWeek.class);
        for (WeeklyDay day : schedule.weekly()) {
            if (day == null || day.weekday() == null || !weekdays.add(day.weekday())) {
                throw new IllegalArgumentException("Each weekday must appear exactly once");
            }
            validateSlots(day.enabled(), day.slots());
        }
        Set<LocalDate> dates = new HashSet<>();
        for (DateOverride day : schedule.overrides()) {
            if (day == null || day.date() == null || !dates.add(day.date())) {
                throw new IllegalArgumentException("Override dates must be unique");
            }
            validateSlots(day.enabled(), day.slots());
        }
    }

    private void validateSlots(Boolean enabled, List<Slot> slots) {
        if (enabled == null || slots == null || (enabled && slots.isEmpty())) {
            throw new IllegalArgumentException("Enabled days require at least one time slot");
        }
        for (Slot slot : slots) {
            if (slot == null || slot.start() == null || slot.end() == null || !slot.start().isBefore(slot.end())
                    || slot.start().getSecond() != 0 || slot.end().getSecond() != 0
                    || slot.start().getNano() != 0 || slot.end().getNano() != 0) {
                throw new IllegalArgumentException("Time slots need a start before the end, in whole minutes");
            }
        }
        List<Slot> ordered = slots.stream().sorted(Comparator.comparing(Slot::start)).toList();
        for (int i = 1; i < ordered.size(); i++) {
            if (ordered.get(i).start().isBefore(ordered.get(i - 1).end())) {
                throw new IllegalArgumentException("Delivery time slots cannot overlap");
            }
        }
    }
}
