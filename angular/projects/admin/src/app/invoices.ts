import { AdminDropdown, DropdownOption } from './dropdown';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { API_BASE } from '@shared/api-base';
import { OrderDelivery } from '@shared/delivery';
import { PriceAdjustment } from '@shared/price-adjustment';
import { DatePicker } from './date-picker';
import { OrderDetails } from './order-details';
import { LanguageService } from './language';
import { RowActions } from './row-actions';
import { SortHeader } from './sort-header';
import { TableFilter } from './table-filter';
import { TableSkeleton } from './table-skeleton';
type Status='PENDING'|'PAID'|'OVERDUE'|'CANCELLED';
interface Variant { id:number; name:string; productName:string }
interface Order extends OrderDelivery { id:number; orderNumber:string; userId:number|null; adjustments?:PriceAdjustment[] }
interface Item { productVariantId:number; quantity:number; unitPrice:number|string }
interface Invoice { id:number; orderId:number; userId:number|null; invoiceDate:string; dueDate:string; status:Status; items:Item[]; delivery?:OrderDelivery|null; adjustments?:PriceAdjustment[] }
interface ItemForm { productVariantId:number; quantity:number; unitPrice:string }
@Component({selector:'app-invoices',imports: [AdminDropdown, DropdownOption, FormsModule,RouterLink,DatePicker,OrderDetails,RowActions,SortHeader,TableFilter,TableSkeleton],templateUrl:'./invoices.html',changeDetection:ChangeDetectionStrategy.OnPush})
export class Invoices {
 readonly i18n=inject(LanguageService); private readonly http=inject(HttpClient); private readonly base=inject(API_BASE);
 readonly invoices=signal<Invoice[]>([]); readonly variants=signal<Variant[]>([]); readonly orders=signal<Order[]>([]); readonly loading=signal(true); readonly busy=signal(false); readonly open=signal(false); readonly error=signal(''); readonly optionsError=signal(''); readonly validation=signal('');
 readonly page=signal(0); readonly sortField=signal<'id'|'orderId'|'invoiceDate'|'dueDate'|'status'>('invoiceDate'); readonly sortDirection=signal<'asc'|'desc'>('desc'); readonly numberFilter=signal(''); readonly statusFilter=signal('');
 readonly statuses:Status[]=['PENDING','PAID','OVERDUE','CANCELLED']; editing:Invoice|null=null; form:{orderId:number;dueDate:string;status:Status;items:ItemForm[]}={orderId:0,dueDate:'',status:'PENDING',items:[]};
 readonly filtered=computed(()=>{const term=this.numberFilter().trim();const status=this.statusFilter();const field=this.sortField();const direction=this.sortDirection()==='asc'?1:-1;return this.invoices().filter(invoice=>(!term||String(invoice.id).includes(term)||String(invoice.orderId).includes(term))&&(!status||invoice.status===status)).slice().sort((a,b)=>{const left=a[field]??'';const right=b[field]??'';return (typeof left==='number'&&typeof right==='number'?left-right:String(left).localeCompare(String(right)))*direction||a.id-b.id;});});
 readonly totalPages=computed(()=>Math.ceil(this.filtered().length/20));readonly visible=computed(()=>this.filtered().slice(this.page()*20,this.page()*20+20));
 constructor(){void this.loadOptions();void this.load();}
 linkedOrderDetails(): { delivery?: OrderDelivery | null; adjustments?: PriceAdjustment[] } {
   const selected = this.orders().find(order => order.id === this.form.orderId);
   const saved = this.editing?.orderId === this.form.orderId ? this.editing : null;
   return { delivery: saved?.delivery ?? selected, adjustments: saved?.adjustments ?? selected?.adjustments };
 }
 async loadOptions():Promise<void>{this.optionsError.set('');try{const [variants,orders]=await Promise.all([firstValueFrom(this.http.get<Variant[]>(`${this.base}/product-variant/all`)),firstValueFrom(this.http.get<Order[]>(`${this.base}/admin/order/all`))]);this.variants.set(variants);this.orders.set(orders);}catch{this.optionsError.set('Could not load invoice options.');}}
 async load():Promise<void>{this.loading.set(true);this.error.set('');try{this.invoices.set(await firstValueFrom(this.http.get<Invoice[]>(`${this.base}/admin/invoice/all`)));this.page.update(page=>Math.min(page,Math.max(0,this.totalPages()-1)));}catch{this.error.set('Could not load invoices.');}finally{this.loading.set(false);}}
 clearFilters():void { this.numberFilter.set(''); this.statusFilter.set(''); this.page.set(0); }
 filterNumber(value:string):void{this.numberFilter.set(value);this.page.set(0);} filterStatus(value:string):void{this.statusFilter.set(value);this.page.set(0);}
 statusOptions():{value:string;label:string}[]{return this.statuses.map(status=>({value:status,label:this.i18n.t(status)}));}
 sortBy(field:'id'|'orderId'|'invoiceDate'|'dueDate'|'status'):void{this.sortDirection.set(this.sortField()===field&&this.sortDirection()==='asc'?'desc':'asc');this.sortField.set(field);this.page.set(0);}
 sortState(field:string):''|'asc'|'desc'{return this.sortField()===field?this.sortDirection():'';} ariaSort(field:string):'ascending'|'descending'|null{return this.sortField()===field?(this.sortDirection()==='asc'?'ascending':'descending'):null;}
 changePage(delta:number):void{const next=this.page()+delta;if(next>=0&&next<this.totalPages())this.page.set(next);}
 formatDate(value:string):string{const iso=value?.slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(iso))return value;const date=new Date(`${iso}T00:00:00Z`);return Number.isNaN(date.getTime())?value:new Intl.DateTimeFormat(this.i18n.language()==='fa'?'fa-IR-u-ca-persian':'en-US',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'}).format(date);}
 edit(row?:Invoice):void{this.editing=row??null;this.form=row?{orderId:row.orderId,dueDate:row.dueDate?.slice(0,10)??'',status:row.status,items:(row.items??[]).map(item=>({productVariantId:item.productVariantId,quantity:item.quantity,unitPrice:String(item.unitPrice)}))}:{orderId:0,dueDate:'',status:'PENDING',items:[{productVariantId:0,quantity:1,unitPrice:''}]};this.validation.set('');this.open.set(true);}
 addItem():void{this.form.items.push({productVariantId:0,quantity:1,unitPrice:''});} removeItem(index:number):void{this.form.items.splice(index,1);}
 async save():Promise<void>{if(this.busy())return;const order=this.orders().find(row=>row.id===this.form.orderId);if(!order?.userId||!this.form.dueDate||!this.form.items.length||this.form.items.some(item=>!item.productVariantId||!Number.isSafeInteger(item.quantity)||item.quantity<=0||!/^\d+(?:\.\d+)?$/.test(item.unitPrice))){this.validation.set('Select an order with a customer, a due date, and valid items.');return;}const dueDate=this.editing&&this.editing.dueDate.slice(0,10)===this.form.dueDate?this.editing.dueDate:`${this.form.dueDate}T00:00:00`;const body={orderId:this.form.orderId,dueDate,status:this.form.status,items:this.form.items.map(item=>({...item}))};this.busy.set(true);this.error.set('');this.validation.set('');try{await firstValueFrom(this.editing?this.http.put(`${this.base}/admin/invoice/update`,body,{params:new HttpParams().set('id',this.editing.id)}):this.http.post(`${this.base}/admin/invoice/save`,body));this.open.set(false);await this.load();}catch(err){this.error.set(err instanceof HttpErrorResponse&&typeof err.error?.message==='string'?err.error.message:'Could not save invoice.');}finally{this.busy.set(false);}}
 async act(row:Invoice,action:'delete'|'cancel'):Promise<void>{const prompt=action==='delete'?'Delete this invoice?':'Cancel this invoice?';if(this.busy()||!confirm(this.i18n.t(prompt)))return;this.busy.set(true);this.error.set('');try{const url=`${this.base}/admin/invoice/${row.id}`;await firstValueFrom(action==='delete'?this.http.delete(url,{responseType:'text'}):this.http.put(`${url}/cancel`,{}));await this.load();}catch(err){this.error.set(err instanceof HttpErrorResponse&&typeof err.error?.message==='string'?err.error.message:'Could not update invoice.');}finally{this.busy.set(false);}}
}
