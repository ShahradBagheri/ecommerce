type Value = string | number | boolean;
type Values = Record<string, Value>;
type Field = {
  key: string;
  example: Value | null;
  rule: string;
  parse: (text: string) => Value;
  optional?: boolean;
};
type Destination = {
  label: string;
  fields: Field[];
  multipart?: boolean;
  images?: readonly string[];
  requiredImage?: string;
  singleton?: boolean;
  method?: 'PUT' | 'POST';
  endpoint?: (values: Values) => string;
  convert?: (values: Values) => object;
};

function field(key: string, example: Value, rule: string, parse: Field['parse'], optional = false): Field {
  return { key, example, rule, parse, optional };
}
function text(key: string, example: string, optional = false): Field {
  return field(key, example, 'Text', value => value, optional);
}
function amount(key: string, example: number, min = 0, whole = false, optional = false, max = Number.MAX_SAFE_INTEGER): Field {
  const rule = `${whole ? 'Whole number' : 'Number'} from ${min > 0 && !whole ? 'above 0' : min} to ${max}`;
  return field(key, example, rule, value => {
    const number = Number(value);
    if (!/^\d+(\.\d+)?$/.test(value) || number < min || number > max || (whole && !Number.isSafeInteger(number))) {
      throw new Error(rule);
    }
    return whole ? number : value;
  }, optional);
}
const id = (key: string, optional = false) => amount(key, 1, 1, true, optional);
function ids(key: string): Field {
  return field(key, '1,2', 'Comma-separated positive IDs', value => {
    const parts = value.split(',').map(part => part.trim());
    if (parts.some(part => !/^[1-9]\d*$/.test(part) || !Number.isSafeInteger(Number(part)))) {
      throw new Error('Use comma-separated positive IDs');
    }
    return parts.join(',');
  }, true);
}
const positive = (key: string) => amount(key, 1, Number.MIN_VALUE);
const priority = () => amount('priority', 0, 0, true);
function choice(key: string, ...choices: string[]): Field {
  const rule = choices.join(' / ');
  return field(key, choices[0], rule, value => {
    const normalized = choices.find(option => option.toLowerCase() === value.toLowerCase());
    if (!normalized) throw new Error(rule);
    return normalized;
  });
}
function flag(key: string): Field {
  return field(key, false, 'TRUE or FALSE', input => choice(key, 'true', 'false').parse(input) === 'true');
}
function date(key: string, optional = false): Field {
  return field(key, '2027-01-15', 'YYYY-MM-DD', value => {
    const parsed = new Date(value + 'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(+parsed) || parsed.toISOString().slice(0, 10) !== value) {
      throw new Error('Use a valid YYYY-MM-DD date');
    }
    return value;
  }, optional);
}
function objectValue(input: unknown): input is Record<string, unknown> {
  return !!input && typeof input === 'object' && !Array.isArray(input);
}
const items = text('items', '[{"productVariantId":1,"quantity":1,"unitPrice":10000}]');
items.rule = 'JSON list of items with productVariantId, quantity and unitPrice. Copy the example format.';
function salesItems(values: Values) {
  let list: unknown;
  try { list = JSON.parse(String(values['items'])); } catch { throw new Error('items must be a valid JSON list'); }
  if (!Array.isArray(list) || !list.length || !list.every((item: unknown) =>
    objectValue(item) && Number.isSafeInteger(item['productVariantId']) && Number(item['productVariantId']) > 0 &&
    Number.isSafeInteger(item['quantity']) && Number(item['quantity']) > 0 &&
    ['string', 'number'].includes(typeof item['unitPrice']) && /^\d+(\.\d+)?$/.test(String(item['unitPrice'])))) {
    throw new Error('Each item needs a variant ID, positive whole quantity and valid unit price');
  }
  return list.map(item => ({
    productVariantId: item.productVariantId, quantity: item.quantity, unitPrice: String(item.unitPrice),
  }));
}
const weekdays = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
const scheduleField = text('schedule', JSON.stringify({
  weekly: weekdays.map(weekday => ({ weekday, enabled: true, slots: [{ start: '09:00', end: '17:00' }] })),
  overrides: [],
}));
scheduleField.rule = 'JSON schedule with seven weekly days and an overrides list. Copy the example format.';

export const destinations: Record<string, Destination> = {
  product: {
    label: 'Products', multipart: true, images: ['image'], requiredImage: 'image',
    fields: [text('name', 'Example product'), text('description', 'Product details'), id('baseUnitId'),
      id('subCategoryId'), id('brandId', true), choice('productStockType', 'SHARED', 'VARIANT'), priority()],
  },
  brand: {
    label: 'Brands', multipart: true, images: ['image'], requiredImage: 'image',
    fields: [text('name', 'Example brand'), priority()],
  },
  'product-variant': {
    label: 'Product variants', fields: [text('name', 'Single pack', true), id('productId'), id('unitId'),
      positive('amount'), positive('baseUnitAmount')],
  },
  'product-price': {
    label: 'Product prices', fields: [id('variantId'), positive('basePrice'), amount('salePrice', 5000, 0, false, true),
      date('startDate'), date('endDate', true)],
    convert: values => {
      if (values['endDate'] && values['endDate'] < values['startDate']) throw new Error('End date must be on or after start date');
      return values;
    },
  },
  category: { label: 'Categories', fields: [text('name', 'Pet food'), priority()] },
  subcategory: { label: 'Subcategories', fields: [text('name', 'Dry food'), priority(), id('categoryId')] },
  unit: { label: 'Units', fields: [text('name', 'Kilogram'), text('shortName', 'kg')] },
  showcase: {
    label: 'Showcases', multipart: true, images: ['image'],
    fields: [ids('productIds'), ids('brandIds'), ids('categoryIds'), ids('subcategoryIds'),
      text('caption', 'Featured products', true), flag('mini'), priority()],
    convert: values => {
      if (!['productIds', 'brandIds', 'categoryIds', 'subcategoryIds'].some(key => values[key])) {
        throw new Error('Select at least one showcase destination');
      }
      return values;
    },
  },
  'product-stock': {
    label: 'Product stock', method: 'PUT', fields: [id('id'), choice('action', 'increase', 'decrease'), positive('amount')],
    endpoint: values => 'product-stock/' + values['action'],
    convert: values => ({ id: values['id'], amount: values['amount'] }),
  },
  'stock-movement': {
    label: 'Stock movements', fields: [
      { ...id('productId', true), rule: 'Existing shared-stock product ID. Fill this or productVariantId.' },
      { ...id('productVariantId', true), example: null, rule: 'Existing variant-stock variant ID. Fill this or productId.' },
      id('movementTypeId'), positive('moveAmount'),
    ],
    convert: values => {
      if (Boolean(values['productId']) === Boolean(values['productVariantId'])) throw new Error('Fill exactly one stock owner ID');
      return values;
    },
  },
  'movement-type': {
    label: 'Movement types', fields: [text('name', 'Received stock'), choice('movementDirection', 'POSITIVE', 'NEGATIVE')],
  },
  order: {
    label: 'Orders', fields: [id('userId', true), choice('status', 'PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'), items],
    convert: values => ({ ...values, items: salesItems(values) }),
  },
  invoice: {
    label: 'Invoices', fields: [id('orderId'), date('dueDate'), choice('status', 'PENDING', 'PAID', 'OVERDUE', 'CANCELLED'), items],
    convert: values => ({ ...values, dueDate: values['dueDate'] + 'T00:00:00', items: salesItems(values) }),
  },
  'sale-settings': {
    label: 'Sales settings', method: 'PUT', singleton: true, endpoint: () => 'sale-settings/update',
    fields: [flag('shippingEnabled'), amount('shippingAmount', 10000), flag('taxEnabled'), amount('taxPercentage', 5, 0, false, false, 100)],
    convert: values => ({
      shipping: { enabled: values['shippingEnabled'], amount: values['shippingAmount'] },
      tax: { enabled: values['taxEnabled'], percentage: values['taxPercentage'] },
    }),
  },
  'delivery-schedule': {
    label: 'Delivery schedule', method: 'PUT', singleton: true, endpoint: () => 'delivery-schedule/update',
    fields: [scheduleField],
    convert: values => {
      let schedule: unknown;
      try { schedule = JSON.parse(String(values['schedule'])); } catch { throw new Error('schedule must be valid JSON'); }
      if (!objectValue(schedule) || !Array.isArray(schedule['weekly']) || !Array.isArray(schedule['overrides'])) {
        throw new Error('schedule requires weekly and overrides lists');
      }
      return { weekly: schedule['weekly'], overrides: schedule['overrides'] };
    },
  },
  'store-management': {
    label: 'Store settings', multipart: true, singleton: true, endpoint: () => 'store-settings/update',
    images: ['logo', 'banner', 'darkLogo', 'darkBanner', 'heroImage'],
    fields: [text('storeName', 'My store'), text('aboutDescription', 'About the store', true),
      text('storeTelephone', '02100000000', true), text('storeMobile', '09000000000', true),
      text('storeEmail', 'shop@example.com', true), text('storeAddress', 'Store address', true),
      text('storeTelegramUrl', 'https://t.me/example', true), text('storeInstagramUrl', 'https://instagram.com/example', true),
      text('storeLanguage', 'fa', true), flag('allowNegativeStock')],
  },
};

export function prepareImport(destination: string, cells: Record<string, string>, images: Map<string, Blob>, allowMissingProductPhoto = false) {
  const schema = destinations[destination];
  const values: Values = {};
  for (const field of schema.fields) {
    const value = cells[field.key] ?? '';
    if (!value) {
      if (!field.optional) throw new Error(field.key + ' is required');
      if (destination === 'store-management') values[field.key] = '';
      continue;
    }
    try { values[field.key] = field.parse(value); }
    catch (error) { throw new Error(field.key + ' — ' + (error as Error).message); }
  }
  if (schema.requiredImage && !images.has(schema.requiredImage) && !(destination === 'product' && allowMissingProductPhoto)) {
    throw new Error('Insert a PNG or JPEG in the ' + schema.requiredImage + ' column');
  }
  const endpoint = schema.endpoint?.(values) ?? destination + '/save';
  let body: object = schema.convert?.(values) ?? values;
  if (schema.multipart) {
    const form = new FormData();
    for (const [key, value] of Object.entries(body)) form.append(key, String(value));
    for (const [key, image] of images) form.append(key, image, key + (image.type === 'image/png' ? '.png' : '.jpg'));
    body = form;
  }
  return { method: schema.method ?? 'POST', endpoint, body };
}
