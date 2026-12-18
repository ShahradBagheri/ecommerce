import { AdminDropdown, DropdownOption } from './dropdown';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { API_BASE } from '@shared/api-base';
import { LanguageService } from './language';
import { RowActions } from './row-actions';
import { SortHeader } from './sort-header';
import { TableFilter } from './table-filter';
import { TableSkeleton } from './table-skeleton';
import { OrderDelivery } from '@shared/delivery';
import { PriceAdjustment } from '@shared/price-adjustment';
import { OrderDetails } from './order-details';
type Status='PENDING'|'CONFIRMED'|'SHIPPED'|'DELIVERED'|'CANCELLED';
interface Variant { id:number; name:string; productName:string }
interface Item { productVariantId:number; quantity:number; unitPrice:number|string }
type PaymentStatus = 'AWAITING_PAYMENT' | 'FAILED' | 'PAID' | 'EXPIRED' | 'CANCELLED';
interface Order extends OrderDelivery { paymentStatus?:PaymentStatus|null; paymentExpiresAt?:string|null; simulatedPaymentTotal?:number|null; id:number; orderNumber:string; userId:number|null; orderDate:string; status:Status; subtotal?:number; totalPrice:number|string|null; adjustments?:PriceAdjustment[]; items:Item[] }
interface ItemForm { productVariantId:number; quantity:number; unitPrice:string }
@Component({selector:'app-orders',imports:[AdminDropdown,DropdownOption,FormsModule,RouterLink,RowActions,SortHeader,TableFilter,TableSkeleton,OrderDetails],templateUrl:'./orders.html',changeDetection:ChangeDetectionStrategy.OnPush})
export class Orders {
 readonly i18n=inject(LanguageService); private readonly http=inject(HttpClient); private readonly base=inject(API_BASE);
 readonly orders=signal<Order[]>([]); readonly variants=signal<Variant[]>([]); readonly loading=signal(true); readonly busy=signal(false); readonly open=signal(false); readonly error=signal(''); readonly optionsError=signal(''); readonly validation=signal('');
 readonly page=signal(0); readonly sortField=signal<'id'|'orderNumber'|'orderDate'|'status'>('orderDate'); readonly sortDirection=signal<'asc'|'desc'>('desc'); readonly numberFilter=signal(''); readonly statusFilter=signal('');
 readonly statuses:Status[]=['PENDING','CONFIRMED','SHIPPED','DELIVERED','CANCELLED']; editing:Order|null=null; form:{userId:number|null;status:Status;items:ItemForm[]}={userId:null,status:'PENDING',items:[]};
 readonly filtered=computed(()=>{const term=this.numberFilter().trim().toLowerCase();const status=this.statusFilter();const field=this.sortField();const direction=this.sortDirection()==='asc'?1:-1;return this.orders().filter(order=>(!term||order.orderNumber?.toLowerCase().includes(term)||String(order.id).includes(term))&&(!status||order.status===status)).slice().sort((a,b)=>{const left=a[field]??'';const right=b[field]??'';return (typeof left==='number'&&typeof right==='number'?left-right:String(left).localeCompare(String(right)))*direction||a.id-b.id;});});
 readonly totalPages=computed(()=>Math.ceil(this.filtered().length/20));readonly visible=computed(()=>this.filtered().slice(this.page()*20,this.page()*20+20));
 readonly paymentLabels: Record<PaymentStatus,string> = {
   AWAITING_PAYMENT:'Awaiting test payment', FAILED:'Test payment failed', PAID:'Test payment approved',
   EXPIRED:'Test payment expired', CANCELLED:'Test payment cancelled',
 };
 paymentDeadline(value:string):string {
   return new Intl.DateTimeFormat(this.i18n.language()==='fa'?'fa-IR':'en-US',{hour:'2-digit',minute:'2-digit',second:'2-digit'}).format(new Date(value));
 }
 constructor(){void this.loadOptions();void this.load();}
 async loadOptions():Promise<void>{this.optionsError.set('');try{this.variants.set(await firstValueFrom(this.http.get<Variant[]>(`${this.base}/product-variant/all`)));}catch{this.optionsError.set('Could not load variants.');}}
 async load():Promise<void>{this.loading.set(true);this.error.set('');try{this.orders.set(await firstValueFrom(this.http.get<Order[]>(`${this.base}/admin/order/all`)));this.page.update(page=>Math.min(page,Math.max(0,this.totalPages()-1)));}catch{this.error.set('Could not load orders.');}finally{this.loading.set(false);}}
 clearFilters():void { this.numberFilter.set(''); this.statusFilter.set(''); this.page.set(0); }
 formatAmount(value:number|string|null):string { if(value === null || value === '') return '—'; const amount=Number(value); return Number.isFinite(amount) ? new Intl.NumberFormat(this.i18n.language()==='fa'?'fa-IR':'en-US', {maximumFractionDigits: 2}).format(amount) : String(value); }
 filterNumber(value:string):void{this.numberFilter.set(value);this.page.set(0);} filterStatus(value:string):void{this.statusFilter.set(value);this.page.set(0);}
 statusOptions():{value:string;label:string}[]{return this.statuses.map(status=>({value:status,label:this.i18n.t(status)}));}
 sortBy(field:'id'|'orderNumber'|'orderDate'|'status'):void{this.sortDirection.set(this.sortField()===field&&this.sortDirection()==='asc'?'desc':'asc');this.sortField.set(field);this.page.set(0);}
 sortState(field:string):''|'asc'|'desc'{return this.sortField()===field?this.sortDirection():'';} ariaSort(field:string):'ascending'|'descending'|null{return this.sortField()===field?(this.sortDirection()==='asc'?'ascending':'descending'):null;}
 changePage(delta:number):void{const next=this.page()+delta;if(next>=0&&next<this.totalPages())this.page.set(next);}
 formatDate(value:string):string{const date=new Date(value);return Number.isNaN(date.getTime())?value:new Intl.DateTimeFormat(this.i18n.language()==='fa'?'fa-IR-u-ca-persian':'en-US',{year:'numeric',month:'short',day:'numeric'}).format(date);}
 edit(row?:Order):void{this.editing=row??null;this.form=row?{userId:row.userId,status:row.status,items:(row.items??[]).map(item=>({productVariantId:item.productVariantId,quantity:item.quantity,unitPrice:String(item.unitPrice)}))}:{userId:null,status:'PENDING',items:[{productVariantId:0,quantity:1,unitPrice:''}]};this.validation.set('');this.open.set(true);}
 addItem():void{this.form.items.push({productVariantId:0,quantity:1,unitPrice:''});} removeItem(index:number):void{this.form.items.splice(index,1);}
 async save():Promise<void>{if(this.editing?.paymentStatus || this.busy())return;if((this.editing&&!this.form.userId)||!this.form.items.length||this.form.items.some(item=>!item.productVariantId||!Number.isSafeInteger(item.quantity)||item.quantity<=0||!/^\d+(?:\.\d+)?$/.test(item.unitPrice))){this.validation.set('Enter a customer for existing orders and valid items.');return;}const body={...(this.form.userId?{userId:this.form.userId}:{}),status:this.form.status,items:this.form.items.map(item=>({...item}))};this.busy.set(true);this.error.set('');this.validation.set('');try{await firstValueFrom(this.editing?this.http.put(`${this.base}/admin/order/update`,body,{params:new HttpParams().set('id',this.editing.id)}):this.http.post(`${this.base}/admin/order/save`,body));this.open.set(false);await this.load();}catch(err){this.error.set(err instanceof HttpErrorResponse&&typeof err.error?.message==='string'?err.error.message:'Could not save order.');}finally{this.busy.set(false);}}
 async act(row:Order,action:'delete'|'cancel'|'next-status'):Promise<void>{const prompt=action==='delete'?'Delete this order?':action==='cancel'?'Cancel this order?':'Advance this order to the next status?';if(this.busy()||!confirm(this.i18n.t(prompt)))return;this.busy.set(true);this.error.set('');try{const url=`${this.base}/admin/order/${row.id}`;await firstValueFrom(action==='delete'?this.http.delete(url,{responseType:'text'}):this.http.put(`${url}/${action}`,{}));await this.load();}catch(err){this.error.set(err instanceof HttpErrorResponse&&typeof err.error?.message==='string'?err.error.message:'Could not update order.');}finally{this.busy.set(false);}}
}
