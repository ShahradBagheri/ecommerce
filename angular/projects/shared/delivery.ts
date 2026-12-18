export interface DeliverySlot { start: string; end: string }
export interface AvailableSlot extends DeliverySlot { expiresAt: string }
export interface AvailableDate { date: string; slots: AvailableSlot[] }
export interface DeliveryAvailability { timezone: string; dates: AvailableDate[] }
export interface DeliveryDay { enabled: boolean; slots: DeliverySlot[] }
export interface WeeklyDeliveryDay extends DeliveryDay { weekday: string }
export interface DeliveryOverride extends DeliveryDay { date: string }
export interface DeliverySchedule { weekly: WeeklyDeliveryDay[]; overrides: DeliveryOverride[] }
export interface DeliverySettings { timezone: string; bookingDays: number; schedule: DeliverySchedule }
export interface OrderDelivery {
  deliveryName?: string | null;
  deliveryEmail?: string | null;
  deliveryAddress?: string | null;
  deliveryCity?: string | null;
  deliveryPostalCode?: string | null;
  deliveryLatitude?: number | null;
  deliveryLongitude?: number | null;
  deliveryDate?: string | null;
  deliveryStart?: string | null;
  deliveryEnd?: string | null;
  deliveryTimezone?: string | null;
}

export function timeSlotLabel(slot: DeliverySlot): string {
  return slot.start.slice(0, 5) + ' – ' + slot.end.slice(0, 5);
}
export function deliveryDateLabel(date: string, language: string): string {
  return new Intl.DateTimeFormat(language || 'en', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(date + 'T12:00:00Z'));
}
