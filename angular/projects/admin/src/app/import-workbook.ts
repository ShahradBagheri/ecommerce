import { ValueType, Workbook, type Cell, type Worksheet } from 'exceljs';
import { destinations, prepareImport } from './import-schema';

export interface ImportRow {
  number: number;
  fields: string[];
  imageCount: number;
  request?: ReturnType<typeof prepareImport>;
  error?: string;
}

export function cellText(cell: Cell): string {
  if (cell.type === ValueType.Formula || cell.type === ValueType.Error) {
    throw new Error('Replace formulas and Excel errors with plain values');
  }
  if (cell.value instanceof Date) return cell.value.toISOString().slice(0, 10);
  return cell.text.trim();
}

export function headersFor(destination: string): string[] {
  const schema = destinations[destination];
  return [...schema.fields.map(field => field.key), ...(schema.images ?? [])];
}

function formatHeader(sheet: Worksheet, headers: string[]): void {
  sheet.addRow(headers);
  sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF24465C' } };
  sheet.getRow(1).height = 23;
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
}

export async function makeTemplate(destination: string): Promise<Blob> {
  const schema = destinations[destination];
  const book = new Workbook();
  const data = book.addWorksheet('Import');
  const instructions = book.addWorksheet('Instructions');
  const example = book.addWorksheet('Example');
  const headers = headersFor(destination);
  for (const sheet of [data, example]) {
    formatHeader(sheet, headers);
    headers.forEach((key, index) => {
      sheet.getColumn(index + 1).width = Math.max(19, key.length + 4);
    });
  }
  example.addRow(schema.fields.map(field => field.example));
  instructions.columns = [{ width: 30 }, { width: 17 }, { width: 93 }];
  formatHeader(instructions, ['Field', 'Required', 'How to fill it']);
  instructions.addRow(['Destination', '', schema.label]);
  instructions.addRow(['Import sheet', '', 'Enter your data below the headers. The Example sheet shows sample values and is skipped during import.']);
  instructions.addRow(['Rows', '', schema.singleton ? 'Enter one complete settings row.' : 'Enter one record per row. Use existing store IDs for linked records.']);
  for (const field of schema.fields) instructions.addRow([field.key, field.optional ? 'No' : 'Yes', field.rule]);
  for (const image of schema.images ?? []) {
    instructions.addRow([image, image === schema.requiredImage ? 'Yes' : 'No', 'Insert one PNG or JPEG as a picture over cells. Position its top-left corner inside this column and the corresponding data row.']);
  }
  instructions.getColumn(3).alignment = { wrapText: true, vertical: 'middle' };
  instructions.eachRow((row, number) => { if (number > 1) row.height = 31; });
  const bytes = await book.xlsx.writeBuffer();
  return new Blob([new Uint8Array(bytes as ArrayBuffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

export async function openWorkbook(file: File): Promise<Workbook> {
  if (!/\.xlsx$/i.test(file.name)) throw new Error('Choose an .xlsx workbook');
  if (file.size > 35 * 1024 * 1024) throw new Error('The workbook must be 35 MB or smaller');
  const book = new Workbook();
  await book.xlsx.load(await file.arrayBuffer());
  return book;
}

export async function readImport(file: File, destination: string): Promise<ImportRow[]> {
  return readRows(await openWorkbook(file), destination, (values, images) => prepareImport(destination, values, images));
}

export function readRows(book: Workbook, destination: string,
  prepare: (values: Record<string, string>, images: Map<string, Blob>, row: number) => ImportRow['request']): ImportRow[] {
  const sheet = book.getWorksheet('Import');
  if (!sheet) throw new Error('Use the downloaded template with an Import sheet');
  if (sheet.rowCount > 5001 || sheet.columnCount > 32) throw new Error('Use up to 5,000 data rows per workbook');

  const schema = destinations[destination];
  const headers = headersFor(destination);
  const columns = new Map<string, number>();
  sheet.getRow(1).eachCell((cell, column) => {
    const key = cellText(cell);
    if (!key) return;
    if (!headers.includes(key)) throw new Error('Unexpected header: ' + key);
    if (columns.has(key)) throw new Error('Repeated header: ' + key);
    columns.set(key, column);
  });
  if (headers.some(key => !columns.has(key))) throw new Error('Use all headers from the selected destination template');

  const images = new Map<number, Map<string, Blob>>();
  for (const image of sheet.getImages()) {
    const row = image.range.tl.nativeRow + 1;
    const column = image.range.tl.nativeCol + 1;
    const key = schema.images?.find(name => columns.get(name) === column);
    if (!key || row < 2 || row > 5001) throw new Error('Place each picture in an image column on its data row');
    const media = book.getImage(Number(image.imageId));
    if (!media?.buffer || !['png', 'jpeg'].includes(media.extension)) throw new Error('Pictures must be PNG or JPEG');
    const rowImages = images.get(row) ?? new Map<string, Blob>();
    if (rowImages.has(key)) throw new Error('Use one picture per image column on row ' + row);
    rowImages.set(key, new Blob([new Uint8Array(media.buffer)], { type: 'image/' + media.extension }));
    images.set(row, rowImages);
  }

  const result: ImportRow[] = [];
  const lastRow = Math.max(sheet.rowCount, ...images.keys());
  for (let number = 2; number <= lastRow; number++) {
    const row = sheet.getRow(number);
    const rowImages = images.get(number) ?? new Map<string, Blob>();
    if (!row.hasValues && !rowImages.size) continue;
    const values: Record<string, string> = {};
    const preview: ImportRow = { number, fields: [], imageCount: rowImages.size };
    try {
      for (const [key, column] of columns) {
        const value = cellText(row.getCell(column));
        if (value && schema.images?.includes(key)) throw new Error('Insert a picture in ' + key + ' instead of entering text');
        values[key] = value;
      }
      if (!rowImages.size && !Object.values(values).some(Boolean)) continue;
      preview.fields = schema.fields.slice(0, 3).map(field => values[field.key]).filter(Boolean);
      preview.request = prepare(values, rowImages, number);
    } catch (error) {
      preview.error = (error as Error).message;
    }
    result.push(preview);
  }
  if (schema.singleton && result.length > 1) throw new Error('Enter exactly one row for this settings panel');
  if (!result.length) throw new Error('Add at least one data row to the Import sheet');
  return result;
}
