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
interface Option { id:number; name:string }
interface ShowcaseItem { id:number; productId:number|null; productName:string|null; brandId:number|null; brandName:string|null; categoryId:number|null; categoryName:string|null; subcategoryId:number|null; subcategoryName:string|null; imageUrl:string|null; mini:boolean|null; caption?:string|null; priority:number|null }
interface Page<T> { content:T[]; totalElements:number; totalPages:number }
@Component({selector:'app-showcase',imports: [AdminDropdown, DropdownOption, FormsModule,RouterLink,RowActions,SortHeader,TableFilter,TableSkeleton],templateUrl:'./showcase.html',changeDetection:ChangeDetectionStrategy.OnPush})
export class Showcase {
 readonly i18n=inject(LanguageService); private readonly http=inject(HttpClient); private readonly base=inject(API_BASE);
 readonly rows=signal<ShowcaseItem[]>([]); readonly brands=signal<Option[]>([]); readonly products=signal<Option[]>([]); readonly categories=signal<Option[]>([]); readonly subcategories=signal<Option[]>([]); readonly loading=signal(true); readonly busy=signal(false); readonly open=signal(false); readonly error=signal(''); readonly optionsError=signal(''); readonly validation=signal('');
 readonly page=signal(0); readonly total=signal(0); readonly totalPages=signal(0); readonly sortField=signal(''); readonly sortDirection=signal<'asc'|'desc'>('asc');
 filters={brandName:'',productName:'',categoryName:'',subcategoryName:'',mini:''}; editing:ShowcaseItem|null=null; form={brandId:0,productId:0,categoryId:0,subcategoryId:0,mini:false,caption:'',priority:0}; file:File|null=null; private requestId=0; private readonly changes=new Subject<void>();
 constructor(){this.changes.pipe(debounceTime(400),takeUntilDestroyed()).subscribe(()=>{void this.load();});void this.loadOptions();void this.load();}
 async loadOptions():Promise<void>{this.optionsError.set('');try{const [brands,products,categories,subcategories]=await Promise.all(['brand','product','category','subcategory'].map(path=>firstValueFrom(this.http.get<Option[]>(`${this.base}/${path}/all`))));this.brands.set(brands);this.products.set(products);this.categories.set(categories);this.subcategories.set(subcategories);}catch{this.optionsError.set('Could not load showcase options.');}}
 async load():Promise<void>{const id=++this.requestId;this.loading.set(true);this.error.set('');let params=new HttpParams().set('page',this.page()).set('size',20);for(const [key,value] of Object.entries(this.filters))if(value)params=params.set(key,value);if(this.sortField())params=params.append('sort',`${this.sortField()},${this.sortDirection()}`).append('sort','id,asc');try{const result=await firstValueFrom(this.http.get<Page<ShowcaseItem>>(`${this.base}/showcase-item/search`,{params}));if(id===this.requestId){this.rows.set(result.content);this.total.set(result.totalElements);this.totalPages.set(result.totalPages);}}catch{if(id===this.requestId)this.error.set('Could not load showcase items.');}finally{if(id===this.requestId)this.loading.set(false);}}
 filterChanged(key:keyof Showcase['filters'],value:string):void{this.filters[key]=value;this.page.set(0);this.requestId++;this.changes.next();}
 sortBy(field:string):void{this.sortDirection.set(this.sortField()===field&&this.sortDirection()==='asc'?'desc':'asc');this.sortField.set(field);this.page.set(0);this.requestId++;this.changes.next();}
 sortState(field:string):''|'asc'|'desc'{return this.sortField()===field?this.sortDirection():'';}
 ariaSort(field:string):'ascending'|'descending'|null{return this.sortField()===field?(this.sortDirection()==='asc'?'ascending':'descending'):null;}
 miniOptions():{value:string;label:string}[]{return [{value:'true',label:this.i18n.t('Yes')},{value:'false',label:this.i18n.t('No')}];}
 imageUrl(path:string):string{return /^https?:\/\//i.test(path)?path:`${this.base}/${path.replace(/^\//,'')}`;}
 changePage(delta:number):void{const next=this.page()+delta;if(next>=0&&next<this.totalPages()){this.page.set(next);void this.load();}}
 edit(row?:ShowcaseItem):void{this.editing=row??null;this.form=row?{brandId:row.brandId??0,productId:row.productId??0,categoryId:row.categoryId??0,subcategoryId:row.subcategoryId??0,mini:row.mini??false,caption:row.caption??'',priority:row.priority??0}:{brandId:0,productId:0,categoryId:0,subcategoryId:0,mini:false,caption:'',priority:0};this.file=null;this.validation.set('');this.open.set(true);}
 chooseFile(event:Event):void{this.file=(event.target as HTMLInputElement).files?.[0]??null;}
 async save():Promise<void>{if(this.busy())return;
  const destinations = ['productId','brandId','categoryId','subcategoryId'] as const;
  if (!destinations.some(key => this.form[key])) {
    this.validation.set('Select a showcase destination.');
    return;
  }
  const body = new FormData();
  for (const key of destinations) {
    if (this.form[key]) body.append(key, String(this.form[key]));
  }
  body.append('caption',this.form.caption.trim());
  body.append('mini',String(this.form.mini));body.append('priority',String(this.form.priority));if(this.file)body.append('image',this.file);if(this.editing)body.append('id',String(this.editing.id));this.busy.set(true);this.error.set('');this.validation.set('');try{await firstValueFrom(this.editing?this.http.put(`${this.base}/admin/showcase-item/update`,body):this.http.post(`${this.base}/admin/showcase-item/save`,body));this.open.set(false);await this.load();}catch(err){this.error.set(err instanceof HttpErrorResponse&&typeof err.error?.message==='string'?err.error.message:'Could not save showcase item.');}finally{this.busy.set(false);}}
 async remove(id:number):Promise<void>{if(this.busy()||!confirm(this.i18n.t('Delete this showcase item?')))return;this.busy.set(true);this.error.set('');try{await firstValueFrom(this.http.delete(`${this.base}/admin/showcase-item/${id}`,{responseType:'text'}));if(this.rows().length===1&&this.page()>0)this.page.update(value=>value-1);await this.load();}catch{this.error.set('Could not delete showcase item.');}finally{this.busy.set(false);}}
}
