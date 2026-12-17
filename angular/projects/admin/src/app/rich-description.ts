import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, inject, input, output, ViewChild } from '@angular/core';
import { LanguageService } from './language';
import { safeDescriptionHtml } from '@shared/rich-description';

@Component({
  selector: 'app-rich-description',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="rich-toolbar" role="toolbar" [attr.aria-label]="i18n.t('Description')">
      @for (tool of tools; track tool.label) {
        <button type="button" class="secondary" [attr.title]="i18n.t(tool.label)" [attr.aria-label]="i18n.t(tool.label)" (mousedown)="$event.preventDefault()" (click)="command(tool.command, tool.value)">{{ i18n.t(tool.label) }}</button>
      }
      <label>{{ i18n.t('Text color') }} <input type="color" value="#000000" (mousedown)="rememberSelection()" (input)="command('foreColor', $any($event.target).value)" /></label>
    </div>
    <div #editor class="rich-editor rich-description" contenteditable="true" role="textbox" aria-multiline="true"
         [attr.aria-label]="i18n.t('Description')" (input)="changed()" (paste)="paste($event)" (drop)="$event.preventDefault()" (keyup)="rememberSelection()" (mouseup)="rememberSelection()"></div>
  `,
  styles: [`
    :host { display:block; grid-column:1/-1; }
    .rich-toolbar { display:flex; flex-wrap:wrap; gap:5px; align-items:center; padding:8px; border:1px solid #aeb8c2; border-radius:12px 12px 0 0; }
    .rich-toolbar button { min-height:32px; padding:6px 9px; font-size:.8rem; }
    .rich-toolbar label { display:flex; align-items:center; gap:6px; }
    .rich-toolbar input { width:32px; height:32px; padding:2px; }
    .rich-editor { min-height:280px; border:1px solid #aeb8c2; border-top:0; border-radius:0 0 12px 12px; padding:16px; overflow-wrap:anywhere; }
    .rich-editor:focus { outline:2px solid #3884ad; }
    .rich-editor :is(ul,ol) { padding-inline-start:24px; }
  `],
})
export class RichDescription implements AfterViewInit {
  readonly i18n = inject(LanguageService);
  readonly value = input('');
  readonly valueChange = output<string>();
  @ViewChild('editor', { static: true }) editor!: ElementRef<HTMLElement>;
  private range?: Range;
  readonly tools = [
    { command:'bold', label:'Bold' }, { command:'italic', label:'Italic' }, { command:'underline', label:'Underline' },
    { command:'insertUnorderedList', label:'Bullet list' }, { command:'insertOrderedList', label:'Numbered list' },
    { command:'formatBlock', label:'Heading', value:'h2' }, { command:'formatBlock', label:'Subheading', value:'h3' },
    { command:'formatBlock', label:'Paragraph', value:'p' }, { command:'justifyLeft', label:'Align left' },
    { command:'justifyCenter', label:'Align center' }, { command:'justifyRight', label:'Align right' },
    { command:'justifyFull', label:'Justify' }, { command:'undo', label:'Undo' }, { command:'redo', label:'Redo' },
    { command:'removeFormat', label:'Remove formatting' },
  ];
  ngAfterViewInit(): void {
    this.editor.nativeElement.innerHTML = safeDescriptionHtml(this.value());
  }
  rememberSelection(): void {
    const selection = document.getSelection();
    if (selection?.rangeCount && this.editor.nativeElement.contains(selection.anchorNode)) this.range = selection.getRangeAt(0).cloneRange();
  }
  command(command: string, value?: string): void {
    this.rememberSelection();
    this.editor.nativeElement.focus();
    if (this.range) {
      const selection = document.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(this.range);
    }
    document.execCommand(command, false, value);
    this.changed();
    this.rememberSelection();
  }
  paste(event: ClipboardEvent): void {
    event.preventDefault();
    document.execCommand('insertText', false, event.clipboardData?.getData('text/plain') ?? '');
    this.changed();
  }
  changed(): void { this.valueChange.emit(safeDescriptionHtml(this.editor.nativeElement.innerHTML)); }
}
