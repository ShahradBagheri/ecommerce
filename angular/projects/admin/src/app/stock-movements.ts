import { AdminDropdown, DropdownOption } from './dropdown';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subject, debounceTime, firstValueFrom } from 'rxjs';
import { API_BASE } from '@shared/api-base';
import { LanguageService } from './language';
import { RowActions } from './row-actions';
import { SortHeader } from './sort-header';
import { TableFilter } from './table-filter';
import { TableSkeleton } from './table-skeleton';
interface Option { id:number; name:string; productName?:string; movementDirection?:'POSITIVE'|'NEGATIVE' }
interface Movement { id:number; productId:number|null; productName:string|null; productVariantId:number|null; productVariantName:string|null; moveAmount:number|string; movementTypeId:number }
interface Page<T> { content:T[]; totalElements:number; totalPages:number }
@Component({selector:'app-stock-movements',imports: [AdminDropdown, DropdownOption, FormsModule,RouterLink,RowActions,SortHeader,TableFilter,TableSkeleton],templateUrl:'./stock-movements.html',changeDetection:ChangeDetectionStrategy.OnPush})
export class StockMovements {
 readonly i18n=inject(LanguageService); private readonly http=inject(HttpClient); private readonly base=inject(API_BASE);
 readonly rows=signal<Movement[]>([]); readonly products=signal<Option[]>([]); readonly variants=signal<Option[]>([]); readonly types=signal<Option[]>([]); readonly loading=signal(true); readonly busy=signal(false); readonly open=signal(false); readonly error=signal(''); readonly optionsError=signal(''); readonly validation=signal('');
 readonly page=signal(0); readonly total=signal(0); readonly totalPages=signal(0); readonly sortField=signal(''); readonly sortDirection=signal<'asc'|'desc'>('asc');
 filters={productName:'',productVariantName:''}; editing:Movement|null=null; owner:'product'|'variant'='product'; form={productId:0,productVariantId:0,moveAmount:'',movementTypeId:0}; private requestId=0; private readonly changes=new Subject<void>();
 constructor(){this.changes.pipe(debounceTime(400),takeUntilDestroyed()).subscribe(()=>{void this.load();});void this.loadOptions();void this.load();}
 async loadOptions():Promise<void>{this.optionsError.set('');try{const [products,variants,types]=await Promise.all([this.http.get<Option[]>(`${this.base}/product/findByType`,{params:{stockType:'SHARED'}}),this.http.get<Option[]>(`${this.base}/product-variant/findByProductStockType`,{params:{stockType:'VARIANT'}}),this.http.get<Option[]>(`${this.base}/movement-type/all`)].map(request=>firstValueFrom(request)));this.products.set(products);this.variants.set(variants);this.types.set(types);}catch{this.optionsError.set('Could not load movement options.');}}
 async load():Promise<void>{const id=++this.requestId;this.loading.set(true);this.error.set('');let params=new HttpParams().set('page',this.page()).set('size',20);for(const [key,value] of Object.entries(this.filters))if(value)params=params.set(key,value);if(this.sortField())params=params.append('sort',`${this.sortField()},${this.sortDirection()}`).append('sort','id,asc');try{const result=await firstValueFrom(this.http.get<Page<Movement>>(`${this.base}/stock-movement/search`,{params}));if(id===this.requestId){this.rows.set(result.content);this.total.set(result.totalElements);this.totalPages.set(result.totalPages);}}catch{if(id===this.requestId)this.error.set('Could not load stock movements.');}finally{if(id===this.requestId)this.loading.set(false);}}
 filterChanged(key:keyof StockMovements['filters'],value:string):void{this.filters[key]=value;this.page.set(0);this.requestId++;this.changes.next();}
 sortBy(field:string):void{this.sortDirection.set(this.sortField()===field&&this.sortDirection()==='asc'?'desc':'asc');this.sortField.set(field);this.page.set(0);this.requestId++;this.changes.next();}
 sortState(field:string):''|'asc'|'desc'{return this.sortField()===field?this.sortDirection():'';}
 ariaSort(field:string):'ascending'|'descending'|null{return this.sortField()===field?(this.sortDirection()==='asc'?'ascending':'descending'):null;}
 changePage(delta:number):void{const next=this.page()+delta;if(next>=0&&next<this.totalPages()){this.page.set(next);void this.load();}}
 typeName(id:number):string{return this.types().find(type=>type.id===id)?.name??'—';}
 edit(row?:Movement):void{this.editing=row??null;this.owner=row?.productVariantId?'variant':'product';this.form=row?{productId:row.productId??0,productVariantId:row.productVariantId??0,moveAmount:String(row.moveAmount),movementTypeId:row.movementTypeId}:{productId:0,productVariantId:0,moveAmount:'',movementTypeId:0};this.validation.set('');this.open.set(true);}
 async save():Promise<void>{if(this.busy())return;const target=this.owner==='product'?this.form.productId:this.form.productVariantId;if(!target||!this.form.movementTypeId||!/^\d+(?:\.\d+)?$/.test(this.form.moveAmount)||!(Number(this.form.moveAmount)>0)){this.validation.set('Select a stock owner, a movement type, and a positive amount.');return;}const body={productId:this.owner==='product'?target:null,productVariantId:this.owner==='variant'?target:null,moveAmount:this.form.moveAmount,movementTypeId:this.form.movementTypeId,...(this.editing?{id:this.editing.id}:{})};this.busy.set(true);this.error.set('');this.validation.set('');try{await firstValueFrom(this.editing?this.http.put(`${this.base}/admin/stock-movement/update`,body):this.http.post(`${this.base}/admin/stock-movement/save`,body));this.open.set(false);await this.load();}catch(err){this.error.set(err instanceof HttpErrorResponse&&typeof err.error?.message==='string'?err.error.message:'Could not save stock movement.');}finally{this.busy.set(false);}}
 async remove(id:number):Promise<void>{if(this.busy()||!confirm(this.i18n.t('Delete this movement? The stock balance will not change.')))return;this.busy.set(true);this.error.set('');try{await firstValueFrom(this.http.delete(`${this.base}/admin/stock-movement/${id}`,{responseType:'text'}));if(this.rows().length===1&&this.page()>0)this.page.update(value=>value-1);await this.load();}catch{this.error.set('Could not delete stock movement.');}finally{this.busy.set(false);}}
}
