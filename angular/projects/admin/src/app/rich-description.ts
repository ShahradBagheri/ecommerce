import { AfterViewInit, booleanAttribute, ChangeDetectionStrategy, Component, ElementRef, inject, input, output, ViewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { LanguageService } from './language';
import { safeDescriptionHtml } from '@shared/rich-description';

@Component({
  selector: 'app-rich-description',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  template: `
    <ng-template #toolButtons let-items>
      @for (tool of items; track tool.label) {
        <button type="button" class="secondary" [attr.data-format]="compact() ? tool.command : null"
          [attr.title]="i18n.t(tool.label)" [attr.aria-label]="i18n.t(tool.label)"
          (mousedown)="$event.preventDefault()" (click)="command(tool.command, tool.value)">{{ compact() && tool.symbol ? tool.symbol : i18n.t(tool.label) }}</button>
      }
    </ng-template>
    <ng-template #colorPicker>
      <label>{{ i18n.t('Text color') }} <input type="color" value="#000000" (mousedown)="rememberSelection()" (input)="command('foreColor', $any($event.target).value)" /></label>
    </ng-template>
    <div class="rich-toolbar" role="toolbar" [attr.aria-label]="i18n.t('Description')">
      <ng-container [ngTemplateOutlet]="toolButtons" [ngTemplateOutletContext]="{ $implicit: compact() ? commonTools : tools }" />
      @if (compact()) {
        <details class="more-formatting">
          <summary class="secondary">{{ i18n.t('More formatting') }}</summary>
          <div class="advanced-formatting">
            <ng-container [ngTemplateOutlet]="toolButtons" [ngTemplateOutletContext]="{ $implicit: advancedTools }" />
            <ng-container [ngTemplateOutlet]="colorPicker" />
          </div>
        </details>
      } @else {
        <ng-container [ngTemplateOutlet]="colorPicker" />
      }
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
    .rich-toolbar button[data-format] { margin:0; }
    .rich-toolbar button:is([data-format=bold], [data-format=italic], [data-format=underline]) { min-inline-size:34px; }
    [data-format=bold] { font-weight:700; }
    [data-format=italic] { font-style:italic; }
    [data-format=underline] { text-decoration:underline; }
    .more-formatting summary { width:fit-content; padding:6px 9px; font-size:.8rem; cursor:pointer; }
    .more-formatting[open] { flex-basis:100%; }
    .advanced-formatting { display:flex; flex-wrap:wrap; gap:5px; padding-top:6px; align-items:center; }
    .advanced-formatting input { margin:0; }
    .rich-editor { min-height:280px; border:1px solid #aeb8c2; border-top:0; border-radius:0 0 12px 12px; padding:16px; overflow-wrap:anywhere; }
    .rich-editor:focus { outline:2px solid #3884ad; }
    .rich-editor :is(ul,ol) { padding-inline-start:24px; }
  `],
})
export class RichDescription implements AfterViewInit {
  readonly i18n = inject(LanguageService);
  readonly compact = input(false, { transform: booleanAttribute });
  readonly value = input('');
  readonly valueChange = output<string>();
  @ViewChild('editor', { static: true }) editor!: ElementRef<HTMLElement>;
  private range?: Range;
  readonly commonTools = [
    { command:'bold', label:'Bold', symbol:'B' }, { command:'italic', label:'Italic', symbol:'I' }, { command:'underline', label:'Underline', symbol:'U' },
    { command:'insertUnorderedList', label:'Bullet list' }, { command:'insertOrderedList', label:'Numbered list' },
  ];
  readonly advancedTools = [
    { command:'formatBlock', label:'Heading', value:'h2' }, { command:'formatBlock', label:'Subheading', value:'h3' },
    { command:'formatBlock', label:'Paragraph', value:'p' }, { command:'justifyLeft', label:'Align left' },
    { command:'justifyCenter', label:'Align center' }, { command:'justifyRight', label:'Align right' },
    { command:'justifyFull', label:'Justify' }, { command:'undo', label:'Undo' }, { command:'redo', label:'Redo' },
    { command:'removeFormat', label:'Remove formatting' },
  ];
  readonly tools = [...this.commonTools, ...this.advancedTools];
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
