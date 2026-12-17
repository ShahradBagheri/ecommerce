// Prices arrive in rials. Language changes the presentation only.
export function rialFormatter(language: string) {
  const numbers = new Intl.NumberFormat(language || 'fa', { maximumFractionDigits: 2 });
  const unit = language === 'fa' ? 'ریال' : 'IRR';
  return (value: number) => numbers.format(value) + ' ' + unit;
}
