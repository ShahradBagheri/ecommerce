import { AdminDropdown, DropdownOption } from './dropdown';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subject, debounceTime, firstValueFrom } from 'rxjs';
import { API_BASE } from '@shared/api-base';
import { LanguageService } from './language';
import { SortHeader } from './sort-header';
import { TableFilter } from './table-filter';
import { TableSkeleton } from './table-skeleton';
interface Stock { id:number; productId:number|null; productName:string|null; baseUnitName:string|null; productVariantId:number|null; productVariantName:string|null; quantity:number|string }
interface Page<T> { content:T[]; totalElements:number; totalPages:number }
@Component({selector:'app-stock',imports: [AdminDropdown, DropdownOption, FormsModule,RouterLink,SortHeader,TableFilter,TableSkeleton],templateUrl:'./stock.html',changeDetection:ChangeDetectionStrategy.OnPush})
export class StockPanel {
  readonly i18n=inject(LanguageService); private readonly http=inject(HttpClient); private readonly base=inject(API_BASE);
  readonly rows=signal<Stock[]>([]); readonly loading=signal(true); readonly busy=signal(false); readonly error=signal(''); readonly validation=signal(''); readonly selected=signal<Stock|null>(null);
  readonly page=signal(0); readonly total=signal(0); readonly totalPages=signal(0); readonly sortField=signal(''); readonly sortDirection=signal<'asc'|'desc'>('asc');
  filters={productName:'',productVariantName:''}; action:'increase'|'decrease'='increase'; amount=''; private requestId=0; private readonly changes=new Subject<void>();
  constructor(){ this.changes.pipe(debounceTime(400),takeUntilDestroyed()).subscribe(()=>{void this.load();}); void this.load(); }
  async load():Promise<void>{ const id=++this.requestId; this.loading.set(true); this.error.set(''); let params=new HttpParams().set('page',this.page()).set('size',20); for(const [key,value] of Object.entries(this.filters)) if(value) params=params.set(key,value); if(this.sortField()) params=params.append('sort',`${this.sortField()},${this.sortDirection()}`).append('sort','id,asc');
    try {const result=await firstValueFrom(this.http.get<Page<Stock>>(`${this.base}/product-stock/search`,{params})); if(id===this.requestId){this.rows.set(result.content); this.total.set(result.totalElements); this.totalPages.set(result.totalPages);}} catch {if(id===this.requestId) this.error.set('Could not load stock.');} finally {if(id===this.requestId) this.loading.set(false);} }
  filterChanged(key:keyof StockPanel['filters'],value:string):void {this.filters[key]=value; this.page.set(0); this.requestId++; this.changes.next();}
  sortBy(field:string):void {this.sortDirection.set(this.sortField()===field&&this.sortDirection()==='asc'?'desc':'asc'); this.sortField.set(field); this.page.set(0); this.requestId++; this.changes.next();}
  sortState(field:string):''|'asc'|'desc' {return this.sortField()===field?this.sortDirection():'';}
  ariaSort(field:string):'ascending'|'descending'|null {return this.sortField()===field?(this.sortDirection()==='asc'?'ascending':'descending'):null;}
  changePage(delta:number):void {const next=this.page()+delta; if(next>=0&&next<this.totalPages()){this.page.set(next); void this.load();}}
  adjust(row:Stock):void {this.selected.set(row); this.amount=''; this.action='increase'; this.validation.set(''); this.error.set('');}
  async save():Promise<void> {const row=this.selected(); if(!row||this.busy()) return; if(!/^\d+(?:\.\d+)?$/.test(this.amount)||!(Number(this.amount)>0)){this.validation.set('Enter a positive adjustment amount.'); return;} this.busy.set(true); this.error.set(''); this.validation.set('');
    try {await firstValueFrom(this.http.put(`${this.base}/admin/product-stock/${this.action}`,{id:row.id,amount:this.amount})); this.selected.set(null); await this.load();} catch(err){this.error.set(err instanceof HttpErrorResponse&&typeof err.error?.message==='string'?err.error.message:'Could not adjust stock.');} finally {this.busy.set(false);} }
}
