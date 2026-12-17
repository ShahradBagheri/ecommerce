import { inject, Pipe, PipeTransform } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { safeDescriptionHtml } from '@shared/rich-description';

@Pipe({ name: 'richDescription' })
export class RichDescriptionPipe implements PipeTransform {
  private readonly sanitizer = inject(DomSanitizer);
  transform(html: string): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(safeDescriptionHtml(html));
  }
}
