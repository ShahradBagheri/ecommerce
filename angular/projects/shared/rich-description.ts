/** Rebuild descriptions from a small formatting-only allowlist before rendering. */
export function safeDescriptionHtml(html: string): string {
  const template = document.createElement('template');
  template.innerHTML = html;
  const output = document.createElement('div');
  const tags = new Set(['p','div','span','b','strong','i','em','u','h1','h2','h3','h4','h5','h6','ul','ol','li','font','br']);
  function copy(node: Node, parent: HTMLElement): void {
    if (node.nodeType === Node.TEXT_NODE) { parent.append(document.createTextNode(node.textContent ?? '')); return; }
    if (!(node instanceof HTMLElement)) return;
    const tag = node.tagName.toLowerCase();
    if (!tags.has(tag)) {
      if (!['script','style','iframe','object','template'].includes(tag)) node.childNodes.forEach(child => copy(child, parent));
      return;
    }
    const element = document.createElement(tag);
    const color = node.style.color || node.getAttribute('color') || '';
    const align = node.style.textAlign || node.getAttribute('align') || '';
    if (/^(#[0-9a-f]{3}([0-9a-f]{3})?|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)|[a-z]{3,20})$/i.test(color)) element.style.color = color;
    if (['start','end','left','right','center','justify'].includes(align)) element.style.textAlign = align;
    node.childNodes.forEach(child => copy(child, element));
    parent.append(element);
  }
  template.content.childNodes.forEach(node => copy(node, output));
  return output.innerHTML;
}

export function plainDescriptionHtml(text: string): string {
  const element = document.createElement('div');
  element.textContent = text;
  return element.innerHTML.replace(/\r?\n/g, '<br>');
}

export function hasDescriptionText(html: string): boolean {
  const template = document.createElement('template');
  template.innerHTML = safeDescriptionHtml(html);
  return Boolean(template.content.textContent?.trim());
}
