package com.notshahrad.ecommerce.dto.delivery;

import java.time.*;
import java.util.List;

public record DeliveryScheduleDto(List<WeeklyDay> weekly, List<DateOverride> overrides) {
    public record Slot(LocalTime start, LocalTime end) {}
    public record WeeklyDay(DayOfWeek weekday, Boolean enabled, List<Slot> slots) {}
    public record DateOverride(LocalDate date, Boolean enabled, List<Slot> slots) {}
    public record Settings(String timezone, int bookingDays, DeliveryScheduleDto schedule) {}
    public record AvailableSlot(LocalTime start, LocalTime end, Instant expiresAt) {}
    public record AvailableDate(LocalDate date, List<AvailableSlot> slots) {}
    public record Availability(String timezone, List<AvailableDate> dates) {}
}
