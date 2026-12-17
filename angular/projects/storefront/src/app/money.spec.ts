import { expect, it } from 'vitest';
import { rialFormatter } from './money';

it('keeps rial amounts across languages, including fractional prices', () => {
  for (const language of ['fa', 'en', 'fr', 'es']) {
    const amount = new Intl.NumberFormat(language).format(110000.75);
    expect(rialFormatter(language)(110000.75)).toBe(amount + (language === 'fa' ? ' ریال' : ' IRR'));
  }
});
