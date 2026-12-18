import type { Workbook } from 'exceljs';
import { destinations, prepareImport } from './import-schema';
import { cellText, headersFor, openWorkbook, readRows } from './import-workbook';

export const stages = ['unit', 'category', 'subcategory', 'product', 'product-variant', 'product-price'] as const;
type Stage = typeof stages[number];
type RecordData = Record<string, string | number | null>;
interface CatalogRow {
  stage: Stage;
  number: number;
  values: Record<string, string>;
  images: Map<string, Blob>;
  links: Map<string, CatalogRow>;
}
export interface Batch {
  stage: Stage;
  file: string;
  rows: CatalogRow[];
}

function required<T>(map: Map<string, T>, key: string): T {
  const result = map.get(key);
  if (!result) throw new Error('Missing catalog reference: ' + key);
  return result;
}

function register<T>(map: Map<string, T>, key: string, value: T) {
  if (!key || map.has(key)) throw new Error('Missing or duplicate reference: ' + key);
  map.set(key, value);
}

function reference(book: Workbook, sheet: string, row: number, col: number) {
  const cell = book.getWorksheet(sheet)?.getCell(row, col);
  if (!cell || !cellText(cell)) throw new Error(`Missing reference in ${sheet}, row ${row}`);
  return cellText(cell);
}

function parentNames(book: Workbook) {
  const parents = new Map<number, string>();
  const guide = book.getWorksheet('Parent IDs');
  if (!guide || guide.rowCount > 5001) throw new Error('Expected the Parent IDs sheet');
  for (let row = 2; row <= guide.rowCount; row++) {
    const name = reference(book, 'Parent IDs', row, 1);
    const range = /^C(\d+)(?::C(\d+))?$/.exec(reference(book, 'Parent IDs', row, 3));
    if (!range) throw new Error('Invalid parent range for ' + name);
    const end = Number(range[2] ?? range[1]);
    if (end > 5001 || end < Number(range[1])) throw new Error('Invalid parent range for ' + name);
    for (let i = Number(range[1]); i <= end; i++) {
      if (parents.has(i)) throw new Error('Overlapping parent ranges');
      parents.set(i, name);
    }
  }
  return parents;
}

function identify(book: Workbook): Stage {
  const sheet = book.getWorksheet('Import');
  if (!sheet || sheet.columnCount > 32) throw new Error('Missing or invalid Import sheet');
  const headers: string[] = [];
  sheet.getRow(1).eachCell(cell => headers.push(cellText(cell)));
  const stage = stages.find(key => {
    const expected = headersFor(key);
    return expected.length === headers.length && expected.every(header => headers.includes(header));
  });
  if (!stage) throw new Error('Unrecognized catalog headers');
  return stage;
}

export async function planCatalog(files: File[]): Promise<Batch[]> {
  if (files.length !== stages.length) throw new Error('Select all six catalog workbooks.');
  const books = new Map<string, { file: string; book: Workbook }>();
  for (const file of files) {
    try {
      const book = await openWorkbook(file);
      register(books, identify(book), { file: file.name, book });
    } catch (error) { throw new Error(file.name + ' — ' + (error as Error).message); }
  }
  const parents = parentNames(required(books, 'subcategory').book);
  const units = new Map<string, CatalogRow>();
  const categories = new Map<string, CatalogRow>();
  const subcategories = new Map<string, CatalogRow>();
  const products = new Map<string, CatalogRow>();
  const options = new Map<string, CatalogRow>();
  const variantNames = new Set<string>();
  const priced = new Set<string>();
  const batches = stages.map(stage => {
    const { file, book } = required(books, stage);
    const rows: CatalogRow[] = [];
    const preview = readRows(book, stage, (values, images, number) => {
      const links = new Map<string, CatalogRow>();
      const row = { stage, values, images, number, links };
      const name = values['name'];
      const ref = (col: number) => reference(book, stage === 'product-price' ? 'Variant IDs' : 'Ready IDs', number, col);
      switch (stage) {
        case 'unit': register(units, values['shortName'], row); break;
        case 'category': register(categories, name, row); break;
        case 'subcategory':
          links.set('categoryId', required(categories, parents.get(number) ?? ''));
          register(subcategories, name, row);
          break;
        case 'product':
          if (ref(2) !== name || values['brandId']) throw new Error('Check product name and blank brand ID');
          links.set('baseUnitId', required(units, 'pcs'));
          links.set('subCategoryId', required(subcategories, ref(3)));
          register(products, name, row);
          break;
        case 'product-variant': {
          const pair = JSON.stringify([ref(2), name]);
          if (ref(3) !== name || variantNames.has(pair)) throw new Error('Mismatched or repeated variant');
          variantNames.add(pair);
          links.set('unitId', required(units, 'pcs'));
          links.set('productId', required(products, ref(2)));
          register(options, ref(1), row);
          break;
        }
        case 'product-price': {
          const option = required(options, ref(1));
          if (priced.has(ref(1)) || option.values['name'] !== ref(3) || option.links.get('productId') !== products.get(ref(2))) {
            throw new Error('Mismatched or repeated price reference');
          }
          priced.add(ref(1));
          links.set('variantId', option);
          break;
        }
      }
      // Validate all non-ID values before any HTTP writes. References resolve only during execution.
      const validation = { ...values };
      for (const field of links.keys()) validation[field] = '1';
      prepareImport(stage, validation, images, true);
      rows.push(row);
      return undefined;
    });
    const invalid = preview.find(item => item.error);
    if (invalid) throw new Error(`${file}, row ${invalid.number} — ${invalid.error}`);
    return { stage, rows, file };
  });
  if (priced.size !== options.size) throw new Error('Every variant needs one price.');
  return batches;
}

interface CatalogApi {
  all(stage: Stage): Promise<RecordData[]>;
  create(endpoint: string, body: object): Promise<{ id: number }>;
}

function identity(stage: Stage, item: RecordData) {
  switch (stage) {
    case 'unit': return item['shortName'];
    case 'product-variant': return JSON.stringify([String(item['productId']), item['name']]);
    case 'product-price': return String(item['variantId']);
    default: return item['name'];
  }
}

const compareFields: Record<Stage, string[]> = {
  unit: ['name'], category: ['priority'], subcategory: ['categoryId', 'priority'],
  product: ['baseUnitId', 'subCategoryId', 'productStockType', 'priority', 'description'],
  'product-variant': ['unitId', 'amount', 'baseUnitAmount'],
  'product-price': ['basePrice', 'salePrice', 'startDate', 'endDate'],
};

function comparable(value: unknown) {
  return String(value ?? '').replace(/\r\n/g, '\n').trim();
}

export async function saveCatalog(batches: Batch[], api: CatalogApi,
  progress: (stage: Stage, row: number, status: 'saving' | 'created' | 'matched') => void) {
  const ids = new Map<CatalogRow, number>();
  for (const batch of batches) {
    const { stage } = batch;
    const existing = await api.all(stage);
    for (const row of batch.rows) {
      progress(stage, row.number, 'saving');
      const values = { ...row.values };
      for (const [field, parent] of row.links) {
        const id = ids.get(parent);
        if (!id) throw new Error('Unresolved link for ' + field);
        values[field] = String(id);
      }
      const key = identity(stage, values);
      const matches = existing.filter(item => identity(stage, item) === key);
      const match = matches[0];
      if (matches.length > 1 || (match && compareFields[stage].some(field => comparable(match[field]) !== comparable(values[field])))) {
        throw new Error('Conflicting store record in ' + destinations[stage].label + ', row ' + row.number);
      }
      const request = prepareImport(stage, values, row.images, true);
      const saved = match ?? await api.create(request.endpoint, request.body);
      const id = saved['id'];
      if (typeof id !== 'number' || !Number.isSafeInteger(id) || id < 1) throw new Error('Missing store ID. Check the last saved record.');
      ids.set(row, id);
      progress(stage, row.number, match ? 'matched' : 'created');
    }
  }
}
