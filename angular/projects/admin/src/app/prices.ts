import { AdminDropdown, DropdownOption } from './dropdown';
import { DatePicker } from './date-picker';
import { RowActions } from './row-actions';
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
interface Variant { id:number; name:string; productName:string }
interface Price { id:number; variantId:number; variantName:string; basePrice:number | string; salePrice:number | string | null; startDate:string; endDate:string | null }
interface Page<T> { content:T[]; totalElements:number; totalPages:number }
@Component({ selector:'app-prices', imports: [AdminDropdown, DropdownOption, FormsModule,RouterLink,SortHeader,TableFilter,TableSkeleton, RowActions, DatePicker], templateUrl:'./prices.html', changeDetection:ChangeDetectionStrategy.OnPush })
export class Prices {
  readonly i18n=inject(LanguageService); private readonly http=inject(HttpClient); private readonly base=inject(API_BASE);
  readonly rows=signal<Price[]>([]); readonly variants=signal<Variant[]>([]); readonly loading=signal(true); readonly busy=signal(false); readonly open=signal(false); readonly error=signal(''); readonly optionsError=signal(''); readonly validation=signal('');
  readonly page=signal(0); readonly total=signal(0); readonly totalPages=signal(0); readonly sortField=signal(''); readonly sortDirection=signal<'asc'|'desc'>('asc');
  filters={ productName:'',variantName:'' }; editing:Price|null=null; form={variantId:0,basePrice:'',salePrice:'',startDate:'',endDate:''}; private requestId=0; private readonly changes=new Subject<void>();
  constructor() { this.changes.pipe(debounceTime(400),takeUntilDestroyed()).subscribe(() => { void this.load(); }); void this.loadOptions(); void this.load(); }
  async loadOptions():Promise<void> { this.optionsError.set(''); try { this.variants.set(await firstValueFrom(this.http.get<Variant[]>(`${this.base}/product-variant/all`))); } catch { this.optionsError.set('Could not load variants.'); } }
  async load():Promise<void> { const id=++this.requestId; this.loading.set(true); this.error.set(''); let params=new HttpParams().set('page',this.page()).set('size',20); for (const [key,value] of Object.entries(this.filters)) if (value) params=params.set(key,value); if (this.sortField()) params=params.append('sort',`${this.sortField()},${this.sortDirection()}`).append('sort','id,asc');
    try { const result=await firstValueFrom(this.http.get<Page<Price>>(`${this.base}/product-price/search`,{params})); if (id===this.requestId) { this.rows.set(result.content); this.total.set(result.totalElements); this.totalPages.set(result.totalPages); } } catch { if(id===this.requestId) this.error.set('Could not load prices.'); } finally { if(id===this.requestId) this.loading.set(false); }
  }
  filterChanged(key:keyof Prices['filters'],value:string):void { this.filters[key]=value; this.page.set(0); this.requestId++; this.changes.next(); }
  sortBy(field:string):void { this.sortDirection.set(this.sortField()===field && this.sortDirection()==='asc'?'desc':'asc'); this.sortField.set(field); this.page.set(0); this.requestId++; this.changes.next(); }
  sortState(field:string):''|'asc'|'desc' { return this.sortField()===field?this.sortDirection():''; }
  ariaSort(field:string):'ascending'|'descending'|null { return this.sortField()===field?(this.sortDirection()==='asc'?'ascending':'descending'):null; }
  changePage(delta:number):void { const next=this.page()+delta; if(next>=0&&next<this.totalPages()){ this.page.set(next); void this.load(); } }
  productName(id:number):string { return this.variants().find(variant=>variant.id===id)?.productName ?? '—'; }
  edit(row?:Price):void { this.editing=row??null; this.validation.set(''); this.form=row?{variantId:row.variantId,basePrice:String(row.basePrice),salePrice:row.salePrice===null?'':String(row.salePrice),startDate:row.startDate,endDate:row.endDate??''}:{variantId:0,basePrice:'',salePrice:'',startDate:'',endDate:''}; this.open.set(true); }
  async save():Promise<void> { if(this.busy()) return; this.validation.set(''); if(!this.form.variantId || !(Number(this.form.basePrice)>0) || !this.form.startDate || (this.form.salePrice!=='' && !(Number(this.form.salePrice)>=0))) { this.validation.set('Enter a variant, a positive base price, and a start date.'); return; } if(this.form.endDate && this.form.endDate<this.form.startDate) { this.validation.set('End date must be on or after start date.'); return; }
    const body={variantId:this.form.variantId,basePrice:this.form.basePrice,salePrice:this.form.salePrice===''?null:this.form.salePrice,startDate:this.form.startDate,endDate:this.form.endDate||null,...(this.editing?{id:this.editing.id}:{})}; this.busy.set(true); this.error.set('');
    try { await firstValueFrom(this.editing?this.http.put(`${this.base}/admin/product-price/update`,body):this.http.post(`${this.base}/admin/product-price/save`,body)); this.open.set(false); await this.load(); } catch(err) { this.error.set(err instanceof HttpErrorResponse && typeof err.error?.message==='string'?err.error.message:'Could not save price.'); } finally { this.busy.set(false); }
  }
  async remove(id:number):Promise<void> { if(this.busy()||!confirm(this.i18n.t('Delete this price?'))) return; this.busy.set(true); this.error.set(''); try { await firstValueFrom(this.http.delete(`${this.base}/admin/product-price/${id}`,{responseType:'text'})); if(this.rows().length===1&&this.page()>0) this.page.update(value=>value-1); await this.load(); } catch { this.error.set('Could not delete price.'); } finally { this.busy.set(false); } }
}
