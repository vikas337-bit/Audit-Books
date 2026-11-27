import * as XLSX from 'xlsx';
import { Client, WorkCode, TimesheetEntry, UserProfile, WorkCodeStatus, UserRole, Department, BillingRole } from '../types';

export function parseDepartment(raw: string): Department {
  const s = (raw || '').toLowerCase();
  if (s.includes('tax') || s.includes('transfer') || s.includes('tp') || s.includes('direct')) return 'Direct Taxation & Transfer Pricing';
  if (s.includes('gst') || s.includes('indirect')) return 'Indirect Taxation / GST';
  if (s.includes('advisory') || s.includes('m&a') || s.includes('merger') || s.includes('corporate')) return 'Corporate Advisory & M&A';
  if (s.includes('risk') || s.includes('internal') || s.includes('sox')) return 'Risk Advisory & Internal Audit';
  if (s.includes('account') || s.includes('book') || s.includes('compliance')) return 'Accounting & Compliance';
  return 'Statutory Audit & Assurance';
}

export interface ParseResult<T> {
  success: boolean;
  data: T[];
  headers: string[];
  recognizedFields: { key: string; header: string }[];
  missingFields: string[];
  totalRows: number;
  validRows: number;
  errors: string[];
  detectedFormat?: string;
  sourceApp?: string;
}

export interface ExternalAppPreset {
  id: string;
  name: string;
  category: 'Accounting / ERP' | 'Time & Productivity' | 'HRMS / Payroll' | 'Spreadsheets & Web';
  supportedFormats: string[];
  description: string;
  exportInstructions: string;
  targetTabs: ('clients' | 'workCodes' | 'timesheets' | 'users')[];
  samplePayload: {
    type: 'clients' | 'workCodes' | 'timesheets' | 'users';
    format: 'csv' | 'json' | 'xml';
    content: string;
  };
}

export class ImportParserService {
  /**
   * Parse an Excel workbook (ArrayBuffer) into headers, rows, and CSV representation
   */
  public static parseExcelBuffer(buffer: ArrayBuffer, preferredSheetHint?: string): { headers: string[]; rows: Record<string, string>[]; csvText: string } {
    try {
      const workbook = XLSX.read(buffer, { type: 'array' });
      if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
        return { headers: [], rows: [], csvText: '' };
      }

      // Pick the best sheet: match preferred hint, or find the sheet with the most valid data rows
      let targetSheetName = workbook.SheetNames[0];
      if (preferredSheetHint) {
        const hint = preferredSheetHint.toLowerCase();
        const found = workbook.SheetNames.find(s => s.toLowerCase().includes(hint));
        if (found) {
          targetSheetName = found;
        }
      }

      // If default sheet has very few lines, check other sheets for richer content
      let bestCsv = XLSX.utils.sheet_to_csv(workbook.Sheets[targetSheetName]);
      let bestRowCount = bestCsv ? bestCsv.split('\n').filter(l => l.trim()).length : 0;

      for (const name of workbook.SheetNames) {
        const ws = workbook.Sheets[name];
        const sheetCsv = XLSX.utils.sheet_to_csv(ws);
        const count = sheetCsv ? sheetCsv.split('\n').filter(l => l.trim()).length : 0;
        if (count > bestRowCount) {
          bestRowCount = count;
          targetSheetName = name;
          bestCsv = sheetCsv;
        }
      }

      const parsed = this.parseDelimitedText(bestCsv);
      return { ...parsed, csvText: bestCsv };
    } catch (err) {
      console.error('Error parsing Excel buffer:', err);
      return { headers: [], rows: [], csvText: '' };
    }
  }

  /**
   * Parse XML content (such as Tally Prime Master / Ledger XML or Attendance XML)
   */
  public static parseXmlText(xmlText: string): { headers: string[]; rows: Record<string, string>[] } {
    try {
      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(xmlText, 'text/xml');
      const rows: Record<string, string>[] = [];
      const headersSet = new Set<string>();

      // Check for Tally Ledgers / Masters
      const ledgers = xmlDoc.querySelectorAll('LEDGER');
      if (ledgers.length > 0) {
        ledgers.forEach(node => {
          const rowObj: Record<string, string> = {};
          const name = node.getAttribute('NAME') || node.querySelector('NAME')?.textContent || '';
          const parent = node.querySelector('PARENT')?.textContent || '';
          const address = node.querySelector('ADDRESS')?.textContent || '';
          const pan = node.querySelector('INCOMETAXNUMBER, PANNUMBER, PAN')?.textContent || '';
          const gstin = node.querySelector('PARTYGSTIN, GSTIN')?.textContent || '';
          const email = node.querySelector('EMAIL')?.textContent || '';
          const mobile = node.querySelector('MOBILENUMBER, PHONE')?.textContent || '';

          if (name) {
            rowObj['Client Name'] = name;
            rowObj['Group/Parent'] = parent || 'Tally Ledger';
            rowObj['Address'] = address;
            rowObj['PAN'] = pan;
            rowObj['GSTIN'] = gstin;
            rowObj['Contact Email'] = email;
            rowObj['Phone'] = mobile;
            Object.keys(rowObj).forEach(k => headersSet.add(k));
            rows.push(rowObj);
          }
        });
        return { headers: Array.from(headersSet), rows };
      }

      // Check for Tally Vouchers or Attendance
      const vouchers = xmlDoc.querySelectorAll('VOUCHER');
      if (vouchers.length > 0) {
        vouchers.forEach(v => {
          const rowObj: Record<string, string> = {};
          const date = v.querySelector('DATE')?.textContent || '';
          const party = v.querySelector('PARTYLEDGERNAME, PARTYNAME')?.textContent || '';
          const amount = v.querySelector('AMOUNT')?.textContent || '';
          const narration = v.querySelector('NARRATION')?.textContent || '';

          if (party || narration) {
            rowObj['Date'] = date ? `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}` : '';
            rowObj['Client Name'] = party;
            rowObj['Amount'] = amount;
            rowObj['Description'] = narration;
            Object.keys(rowObj).forEach(k => headersSet.add(k));
            rows.push(rowObj);
          }
        });
        return { headers: Array.from(headersSet), rows };
      }

      // Generic XML Nodes
      const rootChildren = xmlDoc.documentElement ? Array.from(xmlDoc.documentElement.children) : [];
      rootChildren.forEach(child => {
        const rowObj: Record<string, string> = {};
        Array.from(child.children).forEach(field => {
          const tag = field.tagName;
          const val = field.textContent?.trim() || '';
          rowObj[tag] = val;
          headersSet.add(tag);
        });
        if (Object.keys(rowObj).length > 0) {
          rows.push(rowObj);
        }
      });

      return { headers: Array.from(headersSet), rows };
    } catch (err) {
      console.error('Error parsing XML text:', err);
      return { headers: [], rows: [] };
    }
  }

  /**
   * Parse JSON string (handles JSON array of objects or object with rows array)
   */
  public static parseJsonText(jsonText: string): { headers: string[]; rows: Record<string, string>[] } {
    try {
      const parsed = JSON.parse(jsonText);
      let items: any[] = [];
      if (Array.isArray(parsed)) {
        items = parsed;
      } else if (parsed && typeof parsed === 'object') {
        if (Array.isArray(parsed.data)) items = parsed.data;
        else if (Array.isArray(parsed.rows)) items = parsed.rows;
        else if (Array.isArray(parsed.items)) items = parsed.items;
        else if (Array.isArray(parsed.clients)) items = parsed.clients;
        else if (Array.isArray(parsed.workCodes)) items = parsed.workCodes;
        else if (Array.isArray(parsed.timesheets)) items = parsed.timesheets;
        else if (Array.isArray(parsed.users)) items = parsed.users;
        else items = [parsed];
      }

      if (items.length === 0) return { headers: [], rows: [] };

      const headersSet = new Set<string>();
      items.forEach(item => {
        if (item && typeof item === 'object') {
          Object.keys(item).forEach(k => headersSet.add(k));
        }
      });

      const headers = Array.from(headersSet);
      const rows = items.map(item => {
        const rowObj: Record<string, string> = {};
        headers.forEach(h => {
          const val = item[h];
          rowObj[h] = val !== undefined && val !== null ? String(val) : '';
        });
        return rowObj;
      });

      return { headers, rows };
    } catch (err) {
      console.error('Error parsing JSON text:', err);
      return { headers: [], rows: [] };
    }
  }

  /**
   * Normalize arbitrary date representations (ISO, DD/MM/YYYY, DD-Mon-YYYY, Excel serial) to YYYY-MM-DD
   */
  public static normalizeDate(rawDate: string | number | undefined | null): string {
    if (!rawDate) return new Date().toISOString().split('T')[0];
    const trimmed = String(rawDate).trim();
    if (!trimmed) return new Date().toISOString().split('T')[0];

    // Excel numeric serial date (e.g. 45550 or 46280)
    if (/^\d{5}$/.test(trimmed)) {
      try {
        const serial = parseInt(trimmed, 10);
        const utcDays = Math.floor(serial - 25569);
        const date = new Date(utcDays * 86400 * 1000);
        if (!isNaN(date.getTime())) {
          return date.toISOString().split('T')[0];
        }
      } catch {
        // continue
      }
    }

    // Already YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return trimmed;
    }

    // DD/MM/YYYY or DD-MM-YYYY
    const ddmmyyyy = trimmed.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (ddmmyyyy) {
      let day = ddmmyyyy[1].padStart(2, '0');
      let month = ddmmyyyy[2].padStart(2, '0');
      const year = ddmmyyyy[3];
      if (parseInt(month, 10) > 12 && parseInt(day, 10) <= 12) {
        const temp = day;
        day = month;
        month = temp;
      }
      return `${year}-${month}-${day}`;
    }

    // DD-Mon-YYYY (e.g. 14-Sep-2026 or 21 Sep 2026)
    const monthNames: Record<string, string> = {
      jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
      jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12'
    };
    const namedMonth = trimmed.match(/^(\d{1,2})[\s\-]([a-zA-Z]{3,9})[\s\-](\d{4})$/);
    if (namedMonth) {
      const day = namedMonth[1].padStart(2, '0');
      const monStr = namedMonth[2].toLowerCase().slice(0, 3);
      const mon = monthNames[monStr] || '01';
      const year = namedMonth[3];
      return `${year}-${mon}-${day}`;
    }

    // ISO timestamp like 2026-09-14T09:30:00.000Z
    if (trimmed.includes('T')) {
      const datePart = trimmed.split('T')[0];
      if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return datePart;
    }

    // Fallback date parse
    const parsed = new Date(trimmed);
    if (!isNaN(parsed.getTime())) {
      const y = parsed.getFullYear();
      const m = String(parsed.getMonth() + 1).padStart(2, '0');
      const d = String(parsed.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }

    return new Date().toISOString().split('T')[0];
  }

  /**
   * Parse CSV, TSV, or Delimited raw string into an array of row objects
   */
  public static parseDelimitedText(text: string): { headers: string[]; rows: Record<string, string>[] } {
    const cleanText = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
    if (!cleanText) return { headers: [], rows: [] };

    // Check if user pasted JSON
    if (cleanText.startsWith('[') || (cleanText.startsWith('{') && cleanText.endsWith('}'))) {
      const jsonRes = this.parseJsonText(cleanText);
      if (jsonRes.rows.length > 0) return jsonRes;
    }

    // Check if user pasted XML
    if (cleanText.startsWith('<?xml') || cleanText.startsWith('<ENVELOPE') || cleanText.startsWith('<ROOT') || cleanText.startsWith('<TALLYMESSAGE')) {
      const xmlRes = this.parseXmlText(cleanText);
      if (xmlRes.rows.length > 0) return xmlRes;
    }

    // Detect delimiter: Tab, Comma, Semicolon, or Pipe
    const firstLine = cleanText.split('\n')[0] || '';
    const tabCount = (firstLine.match(/\t/g) || []).length;
    const commaCount = (firstLine.match(/,/g) || []).length;
    const semiCount = (firstLine.match(/;/g) || []).length;
    const pipeCount = (firstLine.match(/\|/g) || []).length;

    let delimiter = ',';
    if (tabCount > commaCount && tabCount >= semiCount && tabCount >= pipeCount) delimiter = '\t';
    else if (semiCount > commaCount && semiCount > tabCount && semiCount >= pipeCount) delimiter = ';';
    else if (pipeCount > commaCount && pipeCount > tabCount && pipeCount > semiCount) delimiter = '|';

    const lines = this.splitCsvLines(cleanText);
    if (lines.length === 0) return { headers: [], rows: [] };

    const rawHeaders = this.parseCsvRow(lines[0], delimiter).map(h => 
      h.trim().replace(/^\uFEFF/, '').replace(/^["']|["']$/g, '')
    );
    const rows: Record<string, string>[] = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const values = this.parseCsvRow(line, delimiter);
      const rowObj: Record<string, string> = {};
      rawHeaders.forEach((header, idx) => {
        rowObj[header] = values[idx] !== undefined ? values[idx].trim().replace(/^["']|["']$/g, '') : '';
      });
      rows.push(rowObj);
    }

    return { headers: rawHeaders, rows };
  }

  /**
   * Split lines honoring quotes
   */
  private static splitCsvLines(text: string): string[] {
    const lines: string[] = [];
    let curLine = '';
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if (char === '"') {
        inQuotes = !inQuotes;
        curLine += char;
      } else if (char === '\n' && !inQuotes) {
        lines.push(curLine);
        curLine = '';
      } else {
        curLine += char;
      }
    }
    if (curLine) {
      lines.push(curLine);
    }
    return lines;
  }

  /**
   * Split a single row into cell values
   */
  private static parseCsvRow(line: string, delimiter: string = ','): string[] {
    const result: string[] = [];
    let curVal = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          curVal += '"';
          i++; // skip escaped quote
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === delimiter && !inQuotes) {
        result.push(curVal);
        curVal = '';
      } else {
        curVal += char;
      }
    }
    result.push(curVal);
    return result;
  }

  /**
   * Match header flexibly (case-insensitive, ignoring underscores, spaces, hyphens, slashes, brackets)
   */
  private static findHeader(headers: string[], possibleAliases: string[]): string | undefined {
    const cleanHeaders = headers.map(h => ({
      original: h,
      norm: h.replace(/^\uFEFF/, '').toLowerCase().replace(/[\s_\-\/\\.:()\[\]?]/g, '')
    }));
    const normalizedAliases = possibleAliases.map(a => a.toLowerCase().replace(/[\s_\-\/\\.:()\[\]?]/g, ''));

    // 1. Exact match on normalized header
    const exact = cleanHeaders.find(h => normalizedAliases.includes(h.norm));
    if (exact) return exact.original;

    // 2. Contains match (handles compound titles like "Project Work Code", "Total Hours Logged", etc.)
    const partial = cleanHeaders.find(h => 
      normalizedAliases.some(a => (h.norm && a && (h.norm.includes(a) || a.includes(h.norm))))
    );
    if (partial) return partial.original;

    return undefined;
  }

  /**
   * CLIENTS PARSER (Supports CSV, Excel, JSON, XML, Zoho, QuickBooks, Tally)
   */
  public static parseClients(rawInput: string, existingPartners: UserProfile[] = []): ParseResult<Client> {
    const { headers, rows } = this.parseDelimitedText(rawInput);
    const errors: string[] = [];
    const data: Client[] = [];
    const partnersList = Array.isArray(existingPartners) ? existingPartners : [];

    // Comprehensive aliases for Indian & Global accounting / CRM apps
    const nameH = this.findHeader(headers, [
      'name', 'clientname', 'client_name', 'company', 'companyname', 'customer', 'customername', 
      'displayname', 'partyname', 'ledgername', 'mailingname', 'entity', 'client', 'accountname'
    ]);
    const codeH = this.findHeader(headers, [
      'code', 'clientcode', 'client_code', 'customercode', 'id', 'shortcode', 'clientid', 'customerno', 'accountnumber'
    ]);
    const groupH = this.findHeader(headers, [
      'group', 'groupname', 'parentgroup', 'parent', 'cluster', 'corporategroup', 'under'
    ]);
    const industryH = this.findHeader(headers, [
      'industry', 'sector', 'business', 'domain', 'vertical', 'businessnature'
    ]);
    const panH = this.findHeader(headers, [
      'pan', 'pannumber', 'pan_no', 'incometaxpan', 'itpan', 'incometaxnumber', 'pan/tan'
    ]);
    const gstinH = this.findHeader(headers, [
      'gstin', 'gst', 'gstnumber', 'gst_no', 'gstno', 'partygstin', 'gstidentificationnumber', 'taxid', 'vatnumber'
    ]);
    const partnerH = this.findHeader(headers, [
      'partner', 'leadpartner', 'partnername', 'ca', 'partnerincharge', 'relationshipmanager', 'owner', 'accountmanager'
    ]);
    const emailH = this.findHeader(headers, [
      'email', 'contactemail', 'mail', 'emailaddress', 'emailid', 'billingemail', 'officialemail'
    ]);
    const phoneH = this.findHeader(headers, [
      'phone', 'contactphone', 'mobile', 'telephone', 'mobilenumber', 'phonenumber', 'workphone'
    ]);
    const addressH = this.findHeader(headers, [
      'address', 'location', 'city', 'registeredaddress', 'billingaddress', 'street', 'officeaddress'
    ]);
    const contactH = this.findHeader(headers, [
      'contact', 'contactperson', 'spoc', 'director', 'cfo', 'person', 'attention'
    ]);
    const statusH = this.findHeader(headers, [
      'status', 'active', 'state', 'clientstatus', 'customerstatus'
    ]);

    const recognizedFields: { key: string; header: string }[] = [];
    if (nameH) recognizedFields.push({ key: 'Client Name', header: nameH });
    if (codeH) recognizedFields.push({ key: 'Client Code', header: codeH });
    if (groupH) recognizedFields.push({ key: 'Group/Cluster', header: groupH });
    if (industryH) recognizedFields.push({ key: 'Industry', header: industryH });
    if (panH) recognizedFields.push({ key: 'PAN', header: panH });
    if (gstinH) recognizedFields.push({ key: 'GSTIN', header: gstinH });
    if (partnerH) recognizedFields.push({ key: 'Lead Partner', header: partnerH });
    if (emailH) recognizedFields.push({ key: 'Email', header: emailH });
    if (phoneH) recognizedFields.push({ key: 'Phone', header: phoneH });
    if (contactH) recognizedFields.push({ key: 'Contact Person', header: contactH });

    if (!nameH) {
      return {
        success: false,
        data: [],
        headers,
        recognizedFields,
        missingFields: ['Client Name (e.g. name, client_name, company, customer, party_name)'],
        totalRows: rows.length,
        validRows: 0,
        errors: ['Missing mandatory header: Client / Customer Name. Please select or map a column containing the client name.']
      };
    }

    const defaultPartner = partnersList.find(p => p.role === 'admin') || partnersList[0] || {
      id: 'usr_admin_vikas',
      name: 'CA Vikas Singhania'
    };

    rows.forEach((row, idx) => {
      const name = (nameH ? row[nameH] : '').trim();
      if (!name) return;

      const code = (codeH ? row[codeH] : '') || `CLI-${String(idx + 1).padStart(3, '0')}`;
      const group = (groupH ? row[groupH] : '') || 'Independent';
      const industry = (industryH ? row[industryH] : '') || 'Corporate / General Practice';
      const pan = (panH ? row[panH] : '') || 'PANNA0000A';
      const gstin = (gstinH ? row[gstinH] : '') || '07AAAAA0000A1Z5';
      const partnerName = (partnerH ? row[partnerH] : '') || defaultPartner.name;
      const email = (emailH ? row[emailH] : '') || `accounts@${name.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`;
      const phone = (phoneH ? row[phoneH] : '') || '+91 11 4100 0000';
      const address = (addressH ? row[addressH] : '') || 'Connaught Place, New Delhi';
      const contactPerson = (contactH ? row[contactH] : '') || partnerName || 'Key Account Manager';
      const statusRaw = (statusH ? row[statusH] : '').toLowerCase();
      const status = statusRaw.includes('inact') ? 'inactive' : 'active';

      data.push({
        id: `c_imp_${Date.now()}_${idx}`,
        name,
        code: code.toUpperCase(),
        groupName: group,
        industry,
        contactPerson,
        contactEmail: email,
        phone,
        address,
        totalBilledAmount: 0,
        unbilledAmount: 0,
        pan: pan.toUpperCase(),
        gstin: gstin.toUpperCase(),
        leadPartnerId: defaultPartner.id,
        leadPartnerName: partnerName,
        status
      });
    });

    return {
      success: data.length > 0,
      data,
      headers,
      recognizedFields,
      missingFields: [],
      totalRows: rows.length,
      validRows: data.length,
      errors
    };
  }

  /**
   * WORK CODES / PROJECTS PARSER (Supports CSV, Excel, JSON, Zoho Projects, QuickBooks, Tally)
   */
  public static parseWorkCodes(
    rawInput: string, 
    existingClients: Client[] = [], 
    existingUsers: UserProfile[] = []
  ): ParseResult<WorkCode> {
    const { headers, rows } = this.parseDelimitedText(rawInput);
    const errors: string[] = [];
    const data: WorkCode[] = [];
    const clientsList = Array.isArray(existingClients) ? existingClients : [];
    const usersList = Array.isArray(existingUsers) ? existingUsers : [];

    const codeH = this.findHeader(headers, [
      'code', 'workcode', 'work_code', 'mattercode', 'engagementcode', 'projectcode', 'projectid', 'jobcode', 'projectkey'
    ]);
    const titleH = this.findHeader(headers, [
      'title', 'workcode_title', 'matter', 'description', 'engagement', 'scope', 'name', 'project', 'projectname', 'engagementtitle'
    ]);
    const clientH = this.findHeader(headers, [
      'client', 'clientname', 'client_name', 'company', 'customer', 'customername', 'party'
    ]);
    const deptH = this.findHeader(headers, [
      'department', 'dept', 'practice', 'service', 'vertical', 'category', 'productcategory'
    ]);
    const feeH = this.findHeader(headers, [
      'fee', 'agreedfee', 'agreed_fee', 'amount', 'budget', 'price', 'quotedamount', 'projectamount', 'contractvalue'
    ]);
    const hoursH = this.findHeader(headers, [
      'hours', 'budgetedhours', 'budgeted_hours', 'esthours', 'allocatedhours', 'targethours', 'internalforecast', 'forecast'
    ]);
    const managerH = this.findHeader(headers, [
      'manager', 'managername', 'supervisingmanager', 'reviewer', 'projectmanager', 'lead'
    ]);
    const partnerH = this.findHeader(headers, [
      'partner', 'partnername', 'leadpartner', 'partnerincharge', 'owner', 'lead'
    ]);
    const statusH = this.findHeader(headers, [
      'status', 'state', 'stage', 'projectstatus'
    ]);
    const targetH = this.findHeader(headers, [
      'targetdate', 'duedate', 'deadline', 'completiondate', 'enddate', 'targetcompletiondate'
    ]);

    const recognizedFields: { key: string; header: string }[] = [];
    if (codeH) recognizedFields.push({ key: 'Work / Project Code', header: codeH });
    if (titleH) recognizedFields.push({ key: 'Title / Scope', header: titleH });
    if (clientH) recognizedFields.push({ key: 'Client / Customer Name', header: clientH });
    if (deptH) recognizedFields.push({ key: 'Department / Practice', header: deptH });
    if (feeH) recognizedFields.push({ key: 'Agreed Fee / Quoted', header: feeH });
    if (hoursH) recognizedFields.push({ key: 'Budgeted Hours / Estimate', header: hoursH });
    if (managerH) recognizedFields.push({ key: 'Manager', header: managerH });
    if (partnerH) recognizedFields.push({ key: 'Partner / Owner', header: partnerH });
    if (statusH) recognizedFields.push({ key: 'Status', header: statusH });
    if (targetH) recognizedFields.push({ key: 'Due Date', header: targetH });

    if (!codeH && !titleH) {
      return {
        success: false,
        data: [],
        headers,
        recognizedFields,
        missingFields: ['Work Code or Project Title (e.g. code, title, project, description, name)'],
        totalRows: rows.length,
        validRows: 0,
        errors: ['Missing mandatory header: Work Code or Project Title']
      };
    }

    const defaultPartner = usersList.find(u => u.role === 'admin') || usersList[0] || {
      id: 'usr_admin_vikas',
      name: 'CA Vikas Singhania'
    };
    const defaultManager = usersList.find(u => u.role === 'manager') || defaultPartner;

    rows.forEach((row, idx) => {
      const code = (codeH ? row[codeH] : '').trim() || `JPNR/${new Date().getFullYear()}/PRJ-${String(idx + 1).padStart(3, '0')}`;
      const title = (titleH ? row[titleH] : '').trim() || `Professional Engagement ${code}`;
      const clientName = (clientH ? row[clientH] : '').trim() || clientsList[0]?.name || 'Standard Client';
      const deptRaw = (deptH ? row[deptH] : '').trim();
      const department = parseDepartment(deptRaw);

      const fee = parseFloat((feeH ? row[feeH] : '').replace(/[^0-9.]/g, '')) || 150000;
      const budgetedHours = parseFloat((hoursH ? row[hoursH] : '').replace(/[^0-9.]/g, '')) || 50;
      const managerName = (managerH ? row[managerH] : '').trim() || defaultManager.name;
      const partnerName = (partnerH ? row[partnerH] : '').trim() || defaultPartner.name;

      const rawStatus = (statusH ? row[statusH] : '').toLowerCase();
      let status: WorkCodeStatus = 'ongoing';
      if (rawStatus.includes('clos') || rawStatus.includes('done') || rawStatus.includes('finish') || rawStatus.includes('complete')) {
        status = 'closed';
      } else if (rawStatus.includes('bill')) {
        status = 'billed';
      } else {
        status = 'ongoing';
      }

      const targetDate = this.normalizeDate(targetH ? row[targetH] : '') || '2025-12-31';

      // Match client entity or generate dummy id
      const matchedClient = clientsList.find(c => 
        c.name.toLowerCase() === clientName.toLowerCase() ||
        c.code.toLowerCase() === clientName.toLowerCase()
      );

      data.push({
        id: `wc_imp_${Date.now()}_${idx}`,
        code: code.toUpperCase(),
        title,
        clientId: matchedClient ? matchedClient.id : `cli_auto_${idx}`,
        clientName: matchedClient ? matchedClient.name : clientName,
        department,
        status,
        agreedFee: fee,
        budgetedHours,
        totalHoursBooked: 0,
        billableHoursBooked: 0,
        nonBillableHoursBooked: 0,
        holidayHoursBooked: 0,
        managerId: defaultManager.id,
        managerName,
        partnerId: defaultPartner.id,
        partnerName,
        targetCompletionDate: targetDate,
        assignedUserIds: [defaultManager.id, defaultPartner.id],
        createdAt: new Date().toISOString()
      });
    });

    return {
      success: data.length > 0,
      data,
      headers,
      recognizedFields,
      missingFields: [],
      totalRows: rows.length,
      validRows: data.length,
      errors
    };
  }

  /**
   * TIMESHEETS PARSER (Supports CSV, Excel, Clockify, Toggl, Harvest, Zoho, QuickBooks Time)
   */
  public static parseTimesheets(
    rawInput: string,
    existingUsers: UserProfile[] = [],
    existingClients: Client[] = [],
    existingWorkCodes: WorkCode[] = []
  ): ParseResult<TimesheetEntry> {
    const { headers, rows } = this.parseDelimitedText(rawInput);
    const errors: string[] = [];
    const data: TimesheetEntry[] = [];
    const usersList = Array.isArray(existingUsers) ? existingUsers : [];
    const clientsList = Array.isArray(existingClients) ? existingClients : [];
    const workCodesList = Array.isArray(existingWorkCodes) ? existingWorkCodes : [];

    const dateH = this.findHeader(headers, ['date', 'logdate', 'timesheetdate', 'entrydate', 'startdate', 'workdate', 'activitydate', 'day']);
    const userH = this.findHeader(headers, ['user', 'username', 'staff', 'staffname', 'employee', 'employeename', 'name', 'author', 'member', 'consultant', 'article', 'articles', 'articletrainee', 'resource', 'resourcename', 'membername', 'ca']);
    const userIdH = this.findHeader(headers, ['employeeid', 'userid', 'staffid', 'emp_id', 'id']);
    const userEmailH = this.findHeader(headers, ['email', 'workemail', 'officialemail', 'emailaddress']);
    const clientH = this.findHeader(headers, ['client', 'clientname', 'company', 'customer', 'customername', 'party', 'partyname', 'clientcompany', 'client_name']);
    const codeH = this.findHeader(headers, ['workcode', 'code', 'mattercode', 'project', 'projectname', 'task', 'taskname', 'projectworkcode', 'workcodeid', 'engagement', 'engagementcode', 'jobcode', 'projectcode', 'work_code']);
    const hoursH = this.findHeader(headers, ['hours', 'loggedhours', 'duration', 'time', 'durationdecimal', 'durationh', 'timespent', 'timespenthours', 'logged_hours', 'hoursspent', 'totalhours', 'billablehours']);
    const descH = this.findHeader(headers, ['description', 'desc', 'activity', 'narration', 'notes', 'workdone', 'scope', 'taskdescription', 'workdescription', 'task', 'details', 'comment', 'comments', 'descriptionboxdetail']);
    const billableH = this.findHeader(headers, ['billable', 'isbillable', 'billable?', 'billingstatus', 'billingclassification', 'type', 'billingtype', 'classification']);
    const holidayH = this.findHeader(headers, ['holiday', 'isholiday', 'weekend', 'holidaywork', 'holidayweekendwork', 'isovertime', 'overtime', 'holiday/weekendwork']);

    const recognizedFields: { key: string; header: string }[] = [];
    if (dateH) recognizedFields.push({ key: 'Date', header: dateH });
    if (userH) recognizedFields.push({ key: 'Articles/Employee', header: userH });
    if (clientH) recognizedFields.push({ key: 'Client Name', header: clientH });
    if (codeH) recognizedFields.push({ key: 'Work Code / Project', header: codeH });
    if (hoursH) recognizedFields.push({ key: 'Hours', header: hoursH });
    if (descH) recognizedFields.push({ key: 'Work Description', header: descH });

    if (!hoursH) {
      return {
        success: false,
        data: [],
        headers,
        recognizedFields,
        missingFields: ['Hours / Duration (e.g. Logged Hours, hours, duration, time, duration(decimal))'],
        totalRows: rows.length,
        validRows: 0,
        errors: ['Missing mandatory header: Logged Hours or Duration']
      };
    }

    const defaultManager = usersList.find(u => u.role === 'manager') || usersList[0] || {
      id: 'usr_mgr_rajesh',
      name: 'CA Rajesh Gupta',
      role: 'manager' as UserRole,
      designation: 'Senior Manager',
      ratePerHour: 2200
    };
    const defaultPartner = usersList.find(u => u.role === 'admin') || usersList[0] || {
      id: 'usr_admin_vikas',
      name: 'CA Vikas Singhania',
      role: 'admin' as UserRole,
      designation: 'Managing Partner',
      ratePerHour: 3500
    };
    const defaultUser: UserProfile = usersList[0] || {
      id: 'usr_admin_vikas',
      name: 'CA Vikas Singhania',
      email: 'vikas@jpnr.co.in',
      role: 'admin',
      designation: 'Managing Partner',
      billingRole: 'Partner',
      ratePerHour: 3500,
      department: 'Statutory Audit & Assurance',
      partnerId: '',
      partnerName: '',
      managerId: '',
      managerName: '',
      mfaEnabled: false
    };
    const defaultClient = clientsList[0] || { id: 'cli_01', name: 'Tata Steel Ltd' };
    const defaultWorkCode = workCodesList[0] || { id: 'wc_01', code: 'JPNR/2025/AUD-001', title: 'Statutory Audit & Tax Audit' };

    rows.forEach((row, idx) => {
      // Clean hours parsing
      let rawHourStr = (hoursH ? row[hoursH] : '').trim();
      let hours = 0;
      if (rawHourStr.includes(':')) {
        // HH:MM format like 04:30
        const parts = rawHourStr.split(':');
        hours = (parseFloat(parts[0]) || 0) + ((parseFloat(parts[1]) || 0) / 60);
      } else {
        hours = parseFloat(rawHourStr.replace(/[^0-9.]/g, '')) || 0;
      }
      if (hours <= 0) return;

      const date = this.normalizeDate(dateH ? row[dateH] : '');
      const userName = (userH ? row[userH] : '').trim() || defaultUser.name;
      const rawUserId = (userIdH ? row[userIdH] : '').trim();
      const rawUserEmail = (userEmailH ? row[userEmailH] : '').trim().toLowerCase();
      const clientName = (clientH ? row[clientH] : '').trim() || defaultClient.name;
      const workCodeTitle = (codeH ? row[codeH] : '').trim() || defaultWorkCode.code;
      const desc = (descH ? row[descH] : '').trim() || 'Professional audit & compliance services';

      const billableRaw = (billableH ? row[billableH] : 'true').toLowerCase();
      const isBillable = !(billableRaw.includes('no') || billableRaw.includes('non') || billableRaw === '0' || billableRaw === 'false');

      const holidayRaw = (holidayH ? row[holidayH] : 'false').toLowerCase();
      const isHoliday = holidayRaw.includes('yes') || holidayRaw === '1' || holidayRaw === 'true' || holidayRaw.includes('holiday') || holidayRaw.includes('weekend');

      // Match user, client, workCode
      const matchedUser = usersList.find(u => 
        (rawUserId && u.id.toLowerCase() === rawUserId.toLowerCase()) ||
        (rawUserEmail && u.email.toLowerCase() === rawUserEmail) ||
        u.name.toLowerCase() === userName.toLowerCase() ||
        userName.toLowerCase().includes(u.name.toLowerCase()) ||
        u.name.toLowerCase().includes(userName.toLowerCase())
      ) || defaultUser;

      const matchedClient = clientsList.find(c => 
        c.name.toLowerCase() === clientName.toLowerCase() ||
        c.code.toLowerCase() === clientName.toLowerCase() ||
        clientName.toLowerCase().includes(c.name.toLowerCase())
      ) || defaultClient;

      const matchedWorkCode = workCodesList.find(wc => 
        wc.code.toLowerCase() === workCodeTitle.toLowerCase() ||
        workCodeTitle.toLowerCase().includes(wc.code.toLowerCase()) ||
        wc.title.toLowerCase().includes(workCodeTitle.toLowerCase()) ||
        workCodeTitle.toLowerCase().includes(wc.title.toLowerCase())
      ) || defaultWorkCode;

      data.push({
        id: `ts_imp_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 7)}`,
        userId: matchedUser.id,
        userName: matchedUser.name,
        userRole: matchedUser.role,
        userDesignation: matchedUser.designation || 'Articles/Employee',
        userRatePerHour: matchedUser.ratePerHour || 1500,
        workCodeId: matchedWorkCode.id,
        workCodeString: `${matchedWorkCode.code} - ${matchedWorkCode.title}`,
        clientId: matchedClient.id,
        clientName: matchedClient.name,
        date,
        hours: Math.round(hours * 10) / 10,
        description: desc,
        isBillable,
        isHolidayWork: isHoliday,
        status: 'approved',
        managerId: (matchedWorkCode as any).managerId || defaultManager.id,
        managerName: (matchedWorkCode as any).managerName || defaultManager.name,
        partnerId: (matchedWorkCode as any).partnerId || defaultPartner.id,
        partnerName: (matchedWorkCode as any).partnerName || defaultPartner.name,
        createdAt: new Date().toISOString()
      });
    });

    return {
      success: data.length > 0,
      data,
      headers,
      recognizedFields,
      missingFields: [],
      totalRows: rows.length,
      validRows: data.length,
      errors
    };
  }

  /**
   * USERS / TEAM PARSER (Supports CSV, Excel, peopleHum, Keka, Darwinbox, BambooHR)
   */
  public static parseUsers(rawInput: string): ParseResult<UserProfile> {
    const { headers, rows } = this.parseDelimitedText(rawInput);
    const errors: string[] = [];
    const data: UserProfile[] = [];

    const nameH = this.findHeader(headers, ['name', 'fullname', 'employeename', 'staffname', 'user', 'member']);
    const emailH = this.findHeader(headers, ['email', 'workemail', 'officialemail', 'emailaddress', 'useremail']);
    const desigH = this.findHeader(headers, ['designation', 'title', 'jobtitle', 'position', 'role_name']);
    const roleH = this.findHeader(headers, ['role', 'systemrole', 'userrole', 'accesslevel', 'permission']);
    const deptH = this.findHeader(headers, ['department', 'dept', 'practice', 'team']);
    const rateH = this.findHeader(headers, ['rate', 'hourlyrate', 'rateperhour', 'billingrate', 'costperhour', 'costrate']);
    const billingRoleH = this.findHeader(headers, ['billingrole', 'firmrole', 'band', 'grade']);
    const managerH = this.findHeader(headers, ['manager', 'reportingmanager', 'supervisingmanager', 'supervisor']);
    const partnerH = this.findHeader(headers, ['partner', 'leadpartner', 'partnerincharge']);
    const phoneH = this.findHeader(headers, ['phone', 'mobile', 'cell', 'contactnumber']);

    const recognizedFields: { key: string; header: string }[] = [];
    if (nameH) recognizedFields.push({ key: 'Full Name', header: nameH });
    if (emailH) recognizedFields.push({ key: 'Work Email', header: emailH });
    if (desigH) recognizedFields.push({ key: 'Designation', header: desigH });
    if (deptH) recognizedFields.push({ key: 'Department', header: deptH });
    if (rateH) recognizedFields.push({ key: 'Hourly Rate (₹)', header: rateH });
    if (billingRoleH) recognizedFields.push({ key: 'Billing Role', header: billingRoleH });

    if (!nameH || !emailH) {
      return {
        success: false,
        data: [],
        headers,
        recognizedFields,
        missingFields: ['Full Name and Work Email'],
        totalRows: rows.length,
        validRows: 0,
        errors: ['Missing mandatory columns: Full Name and Work Email']
      };
    }

    rows.forEach((row, idx) => {
      const name = (nameH ? row[nameH] : '').trim();
      const email = (emailH ? row[emailH] : '').trim().toLowerCase();
      if (!name || !email) return;

      const desig = (desigH ? row[desigH] : '').trim() || 'Chartered Accountant';
      const rawRole = (roleH ? row[roleH] : '').toLowerCase();
      let role: UserRole = 'user';
      if (rawRole.includes('admin') || rawRole.includes('partner')) role = 'admin';
      else if (rawRole.includes('manage') || rawRole.includes('lead')) role = 'manager';

      const dept = (deptH ? row[deptH] : '').trim() || 'Statutory Audit & Assurance';
      const rate = parseFloat((rateH ? row[rateH] : '').replace(/[^0-9.]/g, '')) || 1500;
      
      let billingRole: BillingRole = 'Associate';
      const rawBillingRole = (billingRoleH ? row[billingRoleH] : '').toLowerCase();
      if (rawBillingRole.includes('article') || desig.toLowerCase().includes('article')) {
        billingRole = 'Article Trainee';
      } else if (rawBillingRole.includes('partner') || role === 'admin') {
        billingRole = 'Partner';
      } else if (rawBillingRole.includes('senior manager')) {
        billingRole = 'Senior Manager';
      } else if (rawBillingRole.includes('manager') || role === 'manager') {
        billingRole = 'Engagement Manager';
      } else if (rawBillingRole.includes('senior consultant') || desig.toLowerCase().includes('senior')) {
        billingRole = 'Senior Consultant';
      }

      const managerName = (managerH ? row[managerH] : '').trim() || (role === 'user' ? 'CA Rajesh Gupta' : 'Self (Manager)');
      const partnerName = (partnerH ? row[partnerH] : '').trim() || 'CA Vikas Singhania';
      const phone = (phoneH ? row[phoneH] : '').trim() || '+91 98100 00000';

      data.push({
        id: `usr_imp_${Date.now()}_${idx}`,
        name,
        email,
        role,
        designation: desig,
        department: parseDepartment(dept),
        ratePerHour: rate,
        billingRole,
        managerId: 'usr_mgr_rajesh',
        managerName,
        partnerId: 'usr_admin_vikas',
        partnerName,
        phone,
        mfaEnabled: true
      });
    });

    return {
      success: data.length > 0,
      data,
      headers,
      recognizedFields,
      missingFields: [],
      totalRows: rows.length,
      validRows: data.length,
      errors
    };
  }

  /**
   * Pre-configured external apps presets with ready-to-test sample payloads and export guides
   */
  public static getExternalAppPresets(): ExternalAppPreset[] {
    return [
      {
        id: 'tally',
        name: 'Tally Prime / ERP 9',
        category: 'Accounting / ERP',
        supportedFormats: ['XML', 'Excel (.xlsx)', 'CSV'],
        description: 'Import client ledgers, PAN, GSTIN, balances, and attendance vouchers exported from Tally Prime.',
        exportInstructions: 'In Tally: Gateway of Tally > Chart of Accounts > Ledgers > Press Alt+E (Export) > Select XML or Excel/CSV format.',
        targetTabs: ['clients', 'timesheets'],
        samplePayload: {
          type: 'clients',
          format: 'xml',
          content: `<ENVELOPE>
  <BODY>
    <DATA>
      <TALLYMESSAGE>
        <LEDGER NAME="Mahindra &amp; Mahindra Financial Services Ltd">
          <PARENT>Sundry Debtors</PARENT>
          <ADDRESS>Mahindra Towers, P.K. Kurne Chowk, Worli, Mumbai</ADDRESS>
          <INCOMETAXNUMBER>AAACM1234K</INCOMETAXNUMBER>
          <PARTYGSTIN>27AAACM1234K1Z2</PARTYGSTIN>
          <EMAIL>accounts@mahindra.com</EMAIL>
          <MOBILENUMBER>+91 22 2490 1441</MOBILENUMBER>
        </LEDGER>
      </TALLYMESSAGE>
      <TALLYMESSAGE>
        <LEDGER NAME="Godrej Consumer Products Ltd">
          <PARENT>Sundry Debtors</PARENT>
          <ADDRESS>Godrej One, Pirojshanagar, Vikhroli, Mumbai</ADDRESS>
          <INCOMETAXNUMBER>AAACG5678L</INCOMETAXNUMBER>
          <PARTYGSTIN>27AAACG5678L1Z9</PARTYGSTIN>
          <EMAIL>taxation@godrejcp.com</EMAIL>
          <MOBILENUMBER>+91 22 2518 8010</MOBILENUMBER>
        </LEDGER>
      </TALLYMESSAGE>
    </DATA>
  </BODY>
</ENVELOPE>`
        }
      },
      {
        id: 'zoho',
        name: 'Zoho Books & Zoho Projects',
        category: 'Accounting / ERP',
        supportedFormats: ['CSV', 'Excel (.xlsx)', 'JSON'],
        description: 'Import customer contacts, project engagements, and employee timesheet records exported from Zoho.',
        exportInstructions: 'In Zoho Books: Sales > Customers > Click Hamburger menu > Export Customers. In Zoho Projects: Timesheet > Export > Select CSV or XLSX.',
        targetTabs: ['clients', 'workCodes', 'timesheets'],
        samplePayload: {
          type: 'clients',
          format: 'csv',
          content: `Customer Name,Company Name,Customer Code,GST Identification Number,PAN,EmailID,Phone,Billing Address,Payment Terms
"Larsen & Toubro Infotech Ltd","LTI Mindtree","CUST-LTI","27AAACL1234A1Z1","AAACL1234A","billing@ltimindtree.com","+91 22 6776 6776","Technology Tower Powai Mumbai","Net 30"
"HDFC Life Insurance Co Ltd","HDFC Life","CUST-HDFC","27AAACH9876B1Z3","AAACH9876B","ap@hdfclife.com","+91 22 6751 6666","Lodha Excelus Apollo Mills Compound Mahalaxmi Mumbai","Net 15"`
        }
      },
      {
        id: 'quickbooks',
        name: 'QuickBooks Online / Time',
        category: 'Accounting / ERP',
        supportedFormats: ['CSV', 'Excel (.xlsx)'],
        description: 'Import QuickBooks customer list, project engagements, and QuickBooks Time (TSheets) activity logs.',
        exportInstructions: 'In QuickBooks: Customers/Projects > Export to Excel/CSV. In QuickBooks Time: Reports > Detailed Hours > Export to CSV/Excel.',
        targetTabs: ['clients', 'workCodes', 'timesheets'],
        samplePayload: {
          type: 'workCodes',
          format: 'csv',
          content: `Project Name,Project Code,Customer,Service Item,Estimated amount,Budgeted Hours,Project Manager,Lead Partner,Status,Due Date
"Statutory Audit FY25","JPNR/2025/AUD-088","Tata Steel Ltd","Statutory Audit & Assurance",450000,180,"CA Rajesh Gupta","CA Vikas Singhania","ongoing","2025-10-31"
"US Transfer Pricing Benchmarking","JPNR/2025/TAX-089","Infosys BPM Ltd","Direct Taxation & Transfer Pricing",300000,110,"CA Amit Joshi","CA Rohit Mehra","ongoing","2025-11-30"`
        }
      },
      {
        id: 'clockify',
        name: 'Clockify / Toggl Track / Harvest',
        category: 'Time & Productivity',
        supportedFormats: ['CSV', 'Excel (.xlsx)'],
        description: 'Import detailed employee time logs, client names, project matters, and billable hours directly.',
        exportInstructions: 'In Clockify / Toggl: Reports > Detailed Report > Filter date range > Click Export > Select CSV or Excel (.xlsx).',
        targetTabs: ['timesheets'],
        samplePayload: {
          type: 'timesheets',
          format: 'csv',
          content: `Date,User,Email,Client,Project,Task,Description,Duration (decimal),Billable,Hourly Rate (INR)
2025-09-20,"Rahul Verma (CA)","rahul.verma@jpnr.co.in","Tata Steel Ltd","Statutory Audit & Tax Audit FY 2024-25","Vouching","Physical inventory stock count observation at Jamshedpur unit",5.5,"Yes",1800
2025-09-20,"Pooja Sharma","pooja.sharma@jpnr.co.in","Infosys BPM Ltd","Transfer Pricing Study & 3CEB Filing","Analysis","Drafting economic analysis and transaction benchmarking in Royalty payment",4.0,"Yes",2200
2025-09-21,"Aman Gupta","aman.gupta@jpnr.co.in","Tata Steel Ltd","Statutory Audit & Tax Audit FY 2024-25","Field Work","Vouching sample vendor invoices and TDS compliance check",6.0,"Yes",650`
        }
      },
      {
        id: 'peoplehum',
        name: 'peopleHum / Keka / Darwinbox',
        category: 'HRMS / Payroll',
        supportedFormats: ['Excel (.xlsx)', 'CSV', 'JSON'],
        description: 'Import staff rosters, designations, hourly chargeout rates, and departmental mapping from your firm HRMS.',
        exportInstructions: 'In your HRMS: Employees / Directory > Export Employees > Choose XLSX or CSV format.',
        targetTabs: ['users'],
        samplePayload: {
          type: 'users',
          format: 'csv',
          content: `Full Name,Work Email,Role,Designation,Department,Hourly Rate,Billing Role,Reporting Manager,Partner
"CA Sneha Kapoor","sneha.kapoor@jpnr.co.in","manager","Assistant Manager - Indirect Tax","Indirect Taxation / GST",2200,"Engagement Manager","CA Rajesh Gupta","CA Vikas Singhania"
"Aditya Iyer","aditya.iyer@jpnr.co.in","user","CA Finalist / Senior Associate","Statutory Audit & Assurance",1600,"Senior Consultant","CA Rajesh Gupta","CA Vikas Singhania"
"Deepak Nair","deepak.nair@jpnr.co.in","user","Article Assistant Year 2","Accounting & Compliance",650,"Article Trainee","CA Amit Joshi","CA Rohit Mehra"`
        }
      },
      {
        id: 'googlesheets',
        name: 'Google Sheets / Microsoft Excel',
        category: 'Spreadsheets & Web',
        supportedFormats: ['Copy & Paste', 'Excel (.xlsx)', 'CSV', 'TSV'],
        description: 'Copy cells directly from Google Sheets or Excel on the web and paste, or drop the downloaded .xlsx file directly.',
        exportInstructions: 'In Google Sheets: File > Download > Comma-separated values (.csv) or Microsoft Excel (.xlsx), OR simply select cells in sheet and press Ctrl+C to paste here.',
        targetTabs: ['clients', 'workCodes', 'timesheets', 'users'],
        samplePayload: {
          type: 'clients',
          format: 'csv',
          content: `Client Name	Client Code	Group/Parent	Industry	PAN	GSTIN	Lead Partner
Bharat Petroleum Corp Ltd	BPCL	BPCL Group	Oil & Gas	AAACB1234C	27AAACB1234C1Z6	CA Vikas Singhania
Hindustan Unilever Ltd	HUL	Unilever	FMCG	AAACH5432D	27AAACH5432D1Z4	CA Rohit Mehra`
        }
      }
    ];
  }

  /**
   * GENERATE SAMPLE CSV / EXCEL TEMPLATES
   */
  public static getSampleTemplate(type: 'clients' | 'workCodes' | 'timesheets' | 'users'): { filename: string; content: string } {
    switch (type) {
      case 'clients':
        return {
          filename: 'JPNR_Clients_Import_Template.csv',
          content: `Client Name,Client Code,Group/Parent,Industry,PAN,GSTIN,Lead Partner,Status,Contact Email,Phone,Address
Tata Steel Ltd,TSL,Tata Group,Manufacturing,AAACT1234F,07AAACT1234F1Z5,CA Vikas Singhania,active,accounts@tatasteel.com,+91 22 6665 8282,Bombay House Homi Mody Street Mumbai
Infosys BPM Ltd,INFY,Infosys,Information Technology,AAAAB2234G,29AAAAB2234G1Z2,CA Rohit Mehra,active,finance@infosys.com,+91 80 2852 0261,Electronic City Bangalore
DLF Cyber City Developers,DLF,DLF Group,Real Estate & Infrastructure,AAACD3344H,06AAACD3344H1Z8,CA Vikas Singhania,active,billing@dlf.in,+91 124 456 8888,Cyber City Gurugram Haryana`
        };

      case 'workCodes':
        return {
          filename: 'JPNR_WorkCodes_Import_Template.csv',
          content: `Work Code,Title,Client Name,Department,Agreed Fee,Budgeted Hours,Supervising Manager,Engagement Partner,Status,Target Date
JPNR/2025/AUD-001,Statutory Audit & Tax Audit FY 2024-25,Tata Steel Ltd,Statutory Audit & Assurance,350000,160,CA Rajesh Gupta,CA Vikas Singhania,ongoing,2025-09-30
JPNR/2025/TAX-002,Transfer Pricing Study & 3CEB Filing,Infosys BPM Ltd,Direct Taxation & Transfer Pricing,225000,90,CA Amit Joshi,CA Rohit Mehra,ongoing,2025-10-31
JPNR/2025/GST-003,GST Annual Return 9 & 9C Audit,DLF Cyber City Developers,Indirect Taxation / GST,180000,75,CA Rajesh Gupta,CA Vikas Singhania,ongoing,2025-12-31`
        };

      case 'timesheets':
        return {
          filename: 'JPNR_Timesheets_Import_Template.csv',
          content: `Date,Staff Name,Client Name,Work Code,Hours,Description,Billable,Holiday Work,Supervising Manager,Engagement Partner,Article Trainee
2025-09-18,Rahul Verma (CA),Tata Steel Ltd,JPNR/2025/AUD-001,4.5,Vouching of foreign vendor invoices and ledger scrutiny,Billable,No,CA Rajesh Gupta,CA Vikas Singhania,No
2025-09-18,Aman Gupta,Tata Steel Ltd,JPNR/2025/AUD-001,3.0,Fixed assets register physical verification and reconciliation,Billable,No,CA Rajesh Gupta,CA Vikas Singhania,Yes
2025-09-19,Pooja Sharma,Infosys BPM Ltd,JPNR/2025/TAX-002,5.0,Benchmarking study and FAR analysis for international transactions,Billable,No,CA Amit Joshi,CA Rohit Mehra,No`
        };

      case 'users':
        return {
          filename: 'JPNR_Team_Import_Template.csv',
          content: `Full Name,Email,Role,Designation,Department,Hourly Rate,Billing Role,Supervising Manager,Engagement Partner
CA Vikas Singhania,vikas.jpnr@gmail.com,admin,Senior Managing Partner,Statutory Audit & Assurance,4500,Partner,,
CA Rajesh Gupta,rajesh.gupta@jpnr.co.in,manager,Audit Director / Engagement Manager,Statutory Audit & Assurance,2800,Engagement Manager,,CA Vikas Singhania
Rahul Verma (CA),rahul.verma@jpnr.co.in,user,Senior Audit Associate,Statutory Audit & Assurance,1800,Chartered Accountant,CA Rajesh Gupta,CA Vikas Singhania
Aman Gupta,aman.gupta@jpnr.co.in,user,Semi-Qualified Article Trainee,Statutory Audit & Assurance,650,Article Trainee,CA Rajesh Gupta,CA Vikas Singhania`
        };
    }
  }

  /**
   * Download Excel (.xlsx) Template using SheetJS
   */
  public static downloadExcelTemplate(type: 'clients' | 'workCodes' | 'timesheets' | 'users') {
    const sample = this.getSampleTemplate(type);
    const parsed = this.parseDelimitedText(sample.content);

    // Build worksheet from headers & rows
    const wsData = [
      parsed.headers,
      ...parsed.rows.map(r => parsed.headers.map(h => r[h] || ''))
    ];

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    XLSX.utils.book_append_sheet(wb, ws, 'Template');

    const filename = sample.filename.replace('.csv', '.xlsx');
    XLSX.writeFile(wb, filename);
  }

  /**
   * Download JSON Template
   */
  public static downloadJsonTemplate(type: 'clients' | 'workCodes' | 'timesheets' | 'users') {
    const sample = this.getSampleTemplate(type);
    const parsed = this.parseDelimitedText(sample.content);
    const jsonStr = JSON.stringify(parsed.rows, null, 2);

    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', sample.filename.replace('.csv', '.json'));
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
