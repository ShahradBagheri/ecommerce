import { TestBed } from '@angular/core/testing';
import { expect, it } from 'vitest';
import { DatePicker } from './date-picker';
import { LanguageService } from './language';
it('shows Persian calendar dates while emitting Gregorian ISO dates', () => {
  localStorage.setItem('adminLanguage','fa');
  const fixture=TestBed.createComponent(DatePicker); fixture.componentRef.setInput('label','تاریخ شروع'); fixture.componentRef.setInput('value','2024-03-20'); fixture.detectChanges();
  expect(fixture.componentInstance.formattedValue()).toContain('۱۴۰۳');
  expect(fixture.componentInstance.days().some(day=>day.iso==='2024-03-20' && day.day==='۱' && day.inMonth)).toBe(true);
  fixture.componentInstance.toggle(); fixture.detectChanges();
  let selected=''; fixture.componentInstance.valueChange.subscribe(value=>selected=value);
  const button=fixture.nativeElement.querySelector('button[aria-label="2024-03-21"]') as HTMLButtonElement; button.click(); expect(selected).toBe('2024-03-21');
  fixture.componentRef.setInput('min','2024-03-21'); fixture.componentInstance.toggle(); fixture.detectChanges();
  expect((fixture.nativeElement.querySelector('button[aria-label="2024-03-20"]') as HTMLButtonElement).disabled).toBe(true);
  fixture.componentInstance.moveMonth(-1); expect(fixture.componentInstance.days().some(day=>day.iso==='2024-03-19' && day.day==='۲۹' && day.inMonth)).toBe(true);
  TestBed.inject(LanguageService).toggle(); expect(document.documentElement.dir).toBe('ltr'); localStorage.removeItem('adminLanguage');
});

it('shows Gregorian months in English and emits ISO dates', () => {
  localStorage.removeItem('adminLanguage');
  const fixture=TestBed.createComponent(DatePicker); fixture.componentRef.setInput('label','Start date'); fixture.componentRef.setInput('value','2024-02-29'); fixture.detectChanges();
  expect(fixture.componentInstance.monthLabel()).toBe('February 2024');
  expect(fixture.componentInstance.formattedValue()).toBe('February 29, 2024');
  fixture.componentInstance.toggle(); fixture.detectChanges();
  let selected=''; fixture.componentInstance.valueChange.subscribe(value=>selected=value);
  (fixture.nativeElement.querySelector('button[aria-label="2024-02-29"]') as HTMLButtonElement).click(); expect(selected).toBe('2024-02-29');
  fixture.componentInstance.moveMonth(1); fixture.detectChanges(); expect(fixture.componentInstance.monthLabel()).toBe('March 2024');
});
