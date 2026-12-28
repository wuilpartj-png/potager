import type { CellValue, DataValidation, Workbook, Worksheet } from 'exceljs';
import { UNITS, UNIT_LABELS } from '../domain/harvest.ts';
import {
  HARVESTS_SHEET,
  HARVEST_COLUMNS,
  PLANTINGS_SHEET,
  PLANTING_COLUMNS,
  simplify,
  type ExcelRows,
  type SheetRow,
} from '../domain/excelImport.ts';
import { ORIGIN_LABELS, SHARE_LABELS } from '../domain/sowing.ts';

/**
 * The .xlsx workbook (journal 287): one layout for the blank template, the export and the import.
 * ExcelJS is loaded only when it is needed.
 */

export const EXCEL_MESSAGES = {
  unreadable: "Ce fichier n'est pas un classeur Excel (.xlsx) lisible.",
  noSheet: `Il manque la feuille « ${PLANTINGS_SHEET} » ou « ${HARVESTS_SHEET} ». Pars du modèle à remplir.`,
  tooBig: 'Ce fichier est trop gros pour être un carnet de potager.',
  missingColumn: (sheet: string, column: string) => `Feuille ${sheet} : la colonne « ${column} » manque. Pars du modèle à remplir.`,
} as const;

/** The file cannot be used; message is shown as is. */
export class ExcelFileError extends Error {
  override readonly name = 'ExcelFileError';
}

const LISTS_SHEET = 'Listes';
const HELP_SHEET = 'Mode d’emploi';
/** Lines ready to fill in (lists, date format), at least. */
const READY_LINES = 1000;
/** Colours of tokens.css, for Excel (ARGB). */
const HEADER_FILL = 'FF1B5E3B';
const HEADER_TEXT = 'FFFFFFFF';
const LINE = 'FFD9D9D9';

const WIDTHS: Record<string, number> = { species: 22, variety: 22, bed: 11, origin: 18, plantCount: 18, share: 18, quantity: 11, unit: 11, note: 36 };
const DATE_KEYS = new Set(['startOn', 'endOn', 'harvestedOn']);
const NUMBER_KEYS = new Set(['plantCount', 'quantity']);

const HELP = [
  ['Remplir ce fichier'],
  [''],
  [`1. Feuille « ${PLANTINGS_SHEET} » : une ligne par légume planté ou semé sur une planche.`],
  ['    Obligatoire : Légume, Planche, Planté le. Le reste peut rester vide.'],
  ['    « Terminé le » : le jour où la planche a été libérée. Remplis-le pour les années passées.'],
  [`2. Feuille « ${HARVESTS_SHEET} » : une ligne par récolte.`],
  ['    Obligatoire : Récolté le, Légume, Quantité, Unité. La planche, si le légume pousse à plusieurs endroits.'],
  ['    La culture récoltée doit être dans l’appli ou dans la feuille Plantations.'],
  ['3. Enregistre, puis dans l’appli : Réglages, « Excel », Importer un fichier Excel.'],
  [''],
  ['Exemple de plantation : Tomate | Cœur de bœuf | A1 | 15/05/2026 | Plants achetés | 6 | 1/2 planche | 10/10/2026'],
  ['Exemple de récolte : 02/08/2026 | Tomate | Cœur de bœuf | A1 | 1,8 | kg'],
  [''],
  ['Tu peux compléter le même fichier et l’importer à nouveau : les lignes déjà dans l’appli ne sont pas ajoutées deux fois.'],
  ['Corriger une ligne déjà importée se fait dans l’appli. Seule une date de fin ajoutée ici est reprise.'],
];

export interface WorkbookLists {
  species: string[];
  beds: string[];
}

async function newWorkbook(): Promise<Workbook> {
  const module = await import('exceljs');
  return new (module.default ?? module).Workbook();
}

/** The workbook with those rows; with none, it is the template to fill in. */
export async function writeWorkbook(rows: ExcelRows, lists: WorkbookLists): Promise<ArrayBuffer> {
  const book = await newWorkbook();

  const help = book.addWorksheet(HELP_SHEET);
  help.addRows(HELP);
  help.getColumn(1).width = 120;
  help.getCell('A1').font = { bold: true, size: 16, color: { argb: HEADER_FILL } };

  const columns = [
    lists.species,
    lists.beds,
    [ORIGIN_LABELS.bought, ORIGIN_LABELS.direct],
    Object.values(SHARE_LABELS),
    UNITS.map((unit) => UNIT_LABELS[unit]),
  ];
  const listRange = (index: number) => {
    const letter = 'ABCDE'[index];
    return `${LISTS_SHEET}!$${letter}$2:$${letter}$${(columns[index]?.length ?? 0) + 1}`;
  };
  const choices: Record<string, number> = { species: 0, bed: 1, origin: 2, share: 3, unit: 4 };

  addSheet(book, PLANTINGS_SHEET, PLANTING_COLUMNS, rows.plantings);
  addSheet(book, HARVESTS_SHEET, HARVEST_COLUMNS, rows.harvests);

  const sheet = book.addWorksheet(LISTS_SHEET);
  sheet.addRow(['Légumes', 'Planches', 'Origine', 'Place prise', 'Unité']).font = { bold: true };
  columns.forEach((values, c) => values.forEach((value, r) => (sheet.getCell(r + 2, c + 1).value = value)));
  sheet.columns.forEach((column) => (column.width = 22));

  function addSheet<C extends Record<string, string>>(target: Workbook, name: string, labels: C, data: SheetRow<C>[]) {
    const ws = target.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] });
    const keys = Object.keys(labels);
    const last = Math.max(READY_LINES, data.length + 200) + 1;
    ws.columns = keys.map((key) => ({
      key,
      header: labels[key] as string,
      width: WIDTHS[key] ?? 14,
      style: {
        ...(DATE_KEYS.has(key) ? { numFmt: 'dd/mm/yyyy' } : {}),
        border: { bottom: { style: 'hair', color: { argb: LINE } }, right: { style: 'hair', color: { argb: LINE } } },
      },
    }));
    for (const row of data) ws.addRow(keys.map((key) => cellFor(key, row[key as keyof C])));
    const header = ws.getRow(1);
    header.height = 24;
    header.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: HEADER_TEXT } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_FILL } };
      cell.alignment = { vertical: 'middle' };
    });
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: keys.length } };
    keys.forEach((key, i) => {
      const rule = validation(key);
      const letter = ws.getColumn(i + 1).letter;
      if (rule) validations(ws).add(`${letter}2:${letter}${last}`, rule);
    });
  }

  function validation(key: string): DataValidation | null {
    const refuse = { allowBlank: true, showErrorMessage: true, errorTitle: 'Mon potager' };
    if (DATE_KEYS.has(key)) {
      return { ...refuse, type: 'date', operator: 'greaterThan', formulae: [new Date('2000-01-01T00:00:00Z')], error: 'Écris une date, par exemple 15/05/2026.' };
    }
    if (key === 'plantCount') {
      return { ...refuse, type: 'whole', operator: 'greaterThan', formulae: [0], error: 'Écris un nombre entier.' };
    }
    if (key === 'quantity') {
      return { ...refuse, type: 'decimal', operator: 'greaterThan', formulae: [0], error: 'Écris un nombre, par exemple 1,8.' };
    }
    const index = choices[key];
    if (index === undefined || !columns[index]?.length) return null;
    // An export can hold values out of the lists (a batch, an old bed): they stay readable.
    return { ...refuse, type: 'list', formulae: [listRange(index)], error: 'Choisis dans la liste.' };
  }

  return (await book.xlsx.writeBuffer()) as ArrayBuffer;
}

/** ExcelJS can put a rule on a whole range; its types leave that out. */
function validations(sheet: Worksheet): { add(range: string, rule: DataValidation): void } {
  return (sheet as unknown as { dataValidations: { add(range: string, rule: DataValidation): void } }).dataValidations;
}

function cellFor(key: string, text: string): CellValue {
  if (text === '') return null;
  if (DATE_KEYS.has(key)) return new Date(`${text}T00:00:00Z`);
  return NUMBER_KEYS.has(key) ? Number(text) : text;
}

/** The filled lines of a workbook. Throws ExcelFileError when it is not one of ours. */
export async function readWorkbook(content: ArrayBuffer): Promise<ExcelRows> {
  const book = await newWorkbook();
  try {
    await book.xlsx.load(content);
  } catch {
    throw new ExcelFileError(EXCEL_MESSAGES.unreadable);
  }
  const find = (name: string) => book.worksheets.find((ws) => simplify(ws.name) === simplify(name));
  const plantings = find(PLANTINGS_SHEET);
  const harvests = find(HARVESTS_SHEET);
  if (!plantings || !harvests) throw new ExcelFileError(EXCEL_MESSAGES.noSheet);
  return { plantings: readSheet(plantings, PLANTING_COLUMNS), harvests: readSheet(harvests, HARVEST_COLUMNS) };
}

/** Columns are found by their title: they can be moved, and others added. */
function readSheet<C extends Record<string, string>>(sheet: Worksheet, labels: C): SheetRow<C>[] {
  const titles = new Map<string, number>();
  sheet.getRow(1).eachCell((cell, column) => titles.set(simplify(cellText(cell.value)), column));
  const positions = Object.entries(labels).map(([key, label]) => {
    const column = titles.get(simplify(label));
    if (!column) throw new ExcelFileError(EXCEL_MESSAGES.missingColumn(sheet.name, label));
    return [key, column] as const;
  });
  const rows: SheetRow<C>[] = [];
  sheet.eachRow((row, line) => {
    if (line === 1) return;
    const cells = positions.map(([key, column]) => {
      const text = cellText(row.getCell(column).value);
      return [key, DATE_KEYS.has(key) ? dayText(text) : text] as const;
    });
    if (cells.some(([, text]) => text !== '')) rows.push({ line, ...Object.fromEntries(cells) } as SheetRow<C>);
  });
  return rows;
}

function cellText(value: CellValue): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? '' : value.toISOString().slice(0, 10);
  if (typeof value === 'object') {
    if ('richText' in value) return value.richText.map((part) => part.text).join('').trim();
    if ('result' in value) return cellText(value.result as CellValue);
    if ('text' in value) return cellText(value.text as CellValue);
    return '';
  }
  return String(value).trim();
}

/** A date whose cell lost its date format comes as Excel's day number. */
function dayText(text: string): string {
  if (!/^\d{5}(\.\d+)?$/.test(text)) return text;
  return new Date(Math.round((Math.floor(Number(text)) - 25_569) * 86_400_000)).toISOString().slice(0, 10);
}
