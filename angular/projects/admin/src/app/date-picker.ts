import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { LanguageService } from './language';
const persianFormatter = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', {year:'numeric',month:'numeric',day:'numeric',timeZone:'UTC'});
const dayMs=86400000;
function parts(date:Date, persian:boolean):{year:number;month:number;day:number} {
  if (!persian) return {year:date.getUTCFullYear(),month:date.getUTCMonth()+1,day:date.getUTCDate()};
  const values=persianFormatter.formatToParts(date);
  return {year:Number(values.find(part=>part.type==='year')?.value),month:Number(values.find(part=>part.type==='month')?.value),day:Number(values.find(part=>part.type==='day')?.value)};
}
function fromIso(value:string):Date|null { if(!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null; const date=new Date(`${value}T00:00:00Z`); return Number.isNaN(date.getTime()) || date.toISOString().slice(0,10)!==value ? null : date; }
function startOfMonth(date:Date,persian:boolean):Date { return new Date(date.getTime()-(parts(date,persian).day-1)*dayMs); }
interface CalendarDay { iso:string; day:string; inMonth:boolean }
@Component({ selector:'app-date-picker', changeDetection:ChangeDetectionStrategy.OnPush,
  template:`<div class="persian-date-picker"><button class="date-trigger" type="button" (click)="toggle()" [attr.aria-label]="label()" [attr.aria-expanded]="opened()" [attr.aria-required]="required()">{{ formattedValue() || (persian() ? 'انتخاب تاریخ' : 'Select date') }} <span aria-hidden="true">▦</span></button>
    @if (opened()) { <div class="date-popover" role="group" [attr.aria-label]="label()"><div class="calendar-heading"><button type="button" (click)="moveMonth(-1)" [attr.aria-label]="persian() ? 'ماه قبل' : 'Previous month'">{{ persian() ? '›' : '‹' }}</button><strong>{{ monthLabel() }}</strong><button type="button" (click)="moveMonth(1)" [attr.aria-label]="persian() ? 'ماه بعد' : 'Next month'">{{ persian() ? '‹' : '›' }}</button></div><div class="calendar-grid calendar-weekdays" aria-hidden="true">@for (day of weekdays(); track $index) { <span>{{ day }}</span> }</div><div class="calendar-grid">@for (day of days(); track day.iso) { <button type="button" [disabled]="!!min() && day.iso < min()" [attr.aria-label]="day.iso" [class.outside]="!day.inMonth" [class.selected]="day.iso === value()" [attr.aria-pressed]="day.iso === value()" (click)="select(day.iso)">{{ day.day }}</button> }</div><button class="calendar-clear" type="button" (click)="select('')">{{ persian() ? 'پاک کردن' : 'Clear' }}</button></div> }
  </div>` })
export class DatePicker {
  readonly i18n=inject(LanguageService); readonly value=input(''); readonly label=input.required<string>(); readonly required=input(false); readonly min=input(''); readonly valueChange=output<string>();
  readonly opened=signal(false); readonly persian=computed(()=>this.i18n.language()==='fa');
  readonly month=signal(new Date(Date.UTC(new Date().getFullYear(),new Date().getMonth(),new Date().getDate())));
  readonly weekdays=computed(()=>this.persian()?['ش','ی','د','س','چ','پ','ج']:['Su','Mo','Tu','We','Th','Fr','Sa']);
  readonly monthLabel=computed(()=>new Intl.DateTimeFormat(this.persian()?'fa-IR-u-ca-persian':'en-US',{year:'numeric',month:'long',timeZone:'UTC'}).format(this.month()));
  readonly formattedValue=computed(()=>{ const date=fromIso(this.value()); return date ? new Intl.DateTimeFormat(this.persian()?'fa-IR-u-ca-persian':'en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'}).format(date) : ''; });
  readonly days=computed<CalendarDay[]>(()=>{ const start=startOfMonth(this.month(),this.persian()); const current=parts(start,this.persian()); const offset=this.persian()?(start.getUTCDay()+1)%7:start.getUTCDay(); const first=start.getTime()-offset*dayMs; const number=new Intl.NumberFormat(this.persian()?'fa-IR':'en-US'); return Array.from({length:42},(_,index)=>{ const date=new Date(first+index*dayMs); const value=parts(date,this.persian()); return {iso:date.toISOString().slice(0,10),day:number.format(value.day),inMonth:value.month===current.month && value.year===current.year}; }); });
  constructor(){ effect(()=>{ const date=fromIso(this.value()) ?? untracked(this.month); this.month.set(startOfMonth(date,this.persian())); }); }
  toggle():void { this.opened.update(value=>!value); }
  moveMonth(direction:number):void { const start=startOfMonth(this.month(),this.persian()); this.month.set(startOfMonth(new Date(start.getTime()+(direction<0?-1:32)*dayMs),this.persian())); }
  select(value:string):void { this.valueChange.emit(value); this.opened.set(false); }
}


