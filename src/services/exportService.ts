import * as XLSX from 'xlsx';
import { Client, WorkCode, TimesheetEntry } from '../types';

export interface ExportFilterOptions {
  clientId?: string; // 'all' or specific
  status?: 'all' | 'billed' | 'unbilled' | 'ongoing' | 'closed';
  startDate?: string;
  endDate?: string;
}

export class ExportService {
  /**
   * Generates and triggers download of real Microsoft Excel (.xlsx) file
   */
  public static exportToExcel(
    clients: Client[],
    workCodes: WorkCode[],
    timesheets: TimesheetEntry[],
    filters: ExportFilterOptions = {}
  ): void {
    const wb = XLSX.utils.book_new();

    // 1. Filter Work Codes based on options
    let filteredWorkCodes = [...workCodes];
    if (filters.clientId && filters.clientId !== 'all') {
      filteredWorkCodes = filteredWorkCodes.filter(w => w.clientId === filters.clientId);
    }
    if (filters.status && filters.status !== 'all') {
      if (filters.status === 'billed') {
        filteredWorkCodes = filteredWorkCodes.filter(w => w.status === 'billed');
      } else if (filters.status === 'unbilled') {
        filteredWorkCodes = filteredWorkCodes.filter(w => w.status !== 'billed');
      } else {
        filteredWorkCodes = filteredWorkCodes.filter(w => w.status === filters.status);
      }
    }

    // 2. Sheet 1: Billed and Un-billed Work Codes Report
    const workCodeRows = filteredWorkCodes.map(w => ({
      'Work Code': w.code,
      'Engagement Title': w.title,
      'Client Name': w.clientName,
      'Department': w.department,
      'Partner-in-Charge': w.partnerName,
      'Engagement Manager': w.managerName,
      'Status': w.status.toUpperCase(),
      'Agreed Fee (INR)': w.agreedFee,
      'Billed Amount (INR)': w.billedAmount || 0,
      'Unbilled WIP (INR)': w.status === 'billed' ? 0 : w.agreedFee,
      'Budgeted Hours': w.budgetedHours,
      'Total Booked Hours': w.totalHoursBooked,
      'Billable Hours': w.billableHoursBooked,
      'Non-Billable Hours': w.nonBillableHoursBooked,
      'Work on Holiday Hours': w.holidayHoursBooked,
      'Invoice Number': w.invoiceNumber || 'Not Billed',
      'Billed Date': w.billedDate || 'Pending',
      'Target Date': w.targetCompletionDate
    }));

    const wsWorkCodes = XLSX.utils.json_to_sheet(workCodeRows);
    XLSX.utils.book_append_sheet(wb, wsWorkCodes, 'Work Codes & Billing');

    // 3. Sheet 2: Client Summary
    let filteredClients = [...clients];
    if (filters.clientId && filters.clientId !== 'all') {
      filteredClients = filteredClients.filter(c => c.id === filters.clientId);
    }

    const clientRows = filteredClients.map(c => {
      const clientWorkCodes = workCodes.filter(w => w.clientId === c.id);
      const totalHours = clientWorkCodes.reduce((acc, w) => acc + w.totalHoursBooked, 0);
      const billableHours = clientWorkCodes.reduce((acc, w) => acc + w.billableHoursBooked, 0);
      const billedSum = clientWorkCodes.filter(w => w.status === 'billed').reduce((acc, w) => acc + (w.billedAmount || w.agreedFee), 0);
      const unbilledSum = clientWorkCodes.filter(w => w.status !== 'billed').reduce((acc, w) => acc + w.agreedFee, 0);

      return {
        'Client ID': c.code,
        'Client Organization': c.name,
        'Industry': c.industry,
        'Primary Contact': c.contactPerson,
        'Contact Email': c.contactEmail,
        'Phone': c.phone,
        'Registered Address': c.address,
        'Active Engagements': clientWorkCodes.filter(w => w.status === 'ongoing').length,
        'Total Billed Value (INR)': billedSum,
        'Un-Billed Value (INR)': unbilledSum,
        'Total Tracked Hours': totalHours,
        'Total Billable Hours': billableHours
      };
    });

    const wsClients = XLSX.utils.json_to_sheet(clientRows);
    XLSX.utils.book_append_sheet(wb, wsClients, 'Client Master');

    // 4. Sheet 3: Timesheet Detailed Log
    const wsTimesheets = XLSX.utils.json_to_sheet(
      timesheets.map(t => ({
        'Entry ID': t.id,
        'Date': t.date,
        'Staff Name': t.userName,
        'Designation': t.userDesignation,
        'Rate/Hour (INR)': t.userRatePerHour,
        'Work Code': t.workCodeString,
        'Client': t.clientName,
        'Logged Hours': t.hours,
        'Billing Classification': t.isBillable ? 'Billable' : 'Non-Billable',
        'Holiday Work': t.isHolidayWork ? 'YES (Holiday/Weekend)' : 'NO (Regular Workday)',
        'Description Box Detail': t.description,
        'Approval Status': t.status.toUpperCase(),
        'Approved By': t.approvedByManagerId || 'N/A'
      }))
    );
    XLSX.utils.book_append_sheet(wb, wsTimesheets, 'Timesheet Ledger');

    // Generate filename
    const dateStr = new Date().toISOString().split('T')[0];
    const filename = `JPNR_Books_Client_Billing_Report_${dateStr}.xlsx`;

    XLSX.writeFile(wb, filename);
  }

  /**
   * Generates and triggers download of formatted Microsoft Word document (.docx / .doc)
   */
  public static exportToWordDocx(
    clients: Client[],
    workCodes: WorkCode[],
    timesheets: TimesheetEntry[],
    filters: ExportFilterOptions = {}
  ): void {
    let filteredWorkCodes = [...workCodes];
    if (filters.clientId && filters.clientId !== 'all') {
      filteredWorkCodes = filteredWorkCodes.filter(w => w.clientId === filters.clientId);
    }
    if (filters.status && filters.status !== 'all') {
      if (filters.status === 'billed') {
        filteredWorkCodes = filteredWorkCodes.filter(w => w.status === 'billed');
      } else if (filters.status === 'unbilled') {
        filteredWorkCodes = filteredWorkCodes.filter(w => w.status !== 'billed');
      } else {
        filteredWorkCodes = filteredWorkCodes.filter(w => w.status === filters.status);
      }
    }

    const totalBilled = filteredWorkCodes
      .filter(w => w.status === 'billed')
      .reduce((sum, w) => sum + (w.billedAmount || w.agreedFee), 0);

    const totalUnbilled = filteredWorkCodes
      .filter(w => w.status !== 'billed')
      .reduce((sum, w) => sum + w.agreedFee, 0);

    const totalHours = filteredWorkCodes.reduce((sum, w) => sum + w.totalHoursBooked, 0);
    const totalBillableHours = filteredWorkCodes.reduce((sum, w) => sum + w.billableHoursBooked, 0);
    const totalNonBillableHours = filteredWorkCodes.reduce((sum, w) => sum + w.nonBillableHoursBooked, 0);
    const totalHolidayHours = filteredWorkCodes.reduce((sum, w) => sum + w.holidayHoursBooked, 0);

    const dateStr = new Date().toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    // Generate clean, rich HTML content formatted for Microsoft Word / DOCX
    const docContent = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset='utf-8'>
        <title>JPNR Corporate Consultant Pvt Ltd - Client Billing and Timesheet Audit Report</title>
        <style>
          body { font-family: 'Calibri', 'Arial', sans-serif; margin: 40px; color: #1e293b; line-height: 1.5; }
          .header-table { width: 100%; border-bottom: 3px solid #0f172a; margin-bottom: 25px; padding-bottom: 12px; }
          .firm-title { font-size: 26px; font-weight: bold; color: #0f172a; letter-spacing: -0.5px; }
          .firm-sub { font-size: 13px; color: #475569; font-weight: 500; }
          .report-meta { text-align: right; font-size: 12px; color: #64748b; }
          h2 { font-size: 17px; color: #0f172a; border-bottom: 1px solid #cbd5e1; padding-bottom: 6px; margin-top: 25px; margin-bottom: 12px; }
          .summary-card { background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 15px; margin-bottom: 20px; }
          table.data-table { width: 100%; border-collapse: collapse; margin-top: 10px; margin-bottom: 20px; font-size: 12px; }
          table.data-table th { background-color: #0f172a; color: #ffffff; text-align: left; padding: 8px 10px; border: 1px solid #0f172a; }
          table.data-table td { padding: 7px 10px; border: 1px solid #cbd5e1; }
          table.data-table tr:nth-child(even) { background-color: #f8fafc; }
          .badge-billed { background-color: #dcfce7; color: #166534; font-weight: bold; padding: 2px 6px; border-radius: 4px; }
          .badge-unbilled { background-color: #fef3c7; color: #92400e; font-weight: bold; padding: 2px 6px; border-radius: 4px; }
          .badge-ongoing { background-color: #dbeafe; color: #1e40af; font-weight: bold; padding: 2px 6px; border-radius: 4px; }
          .sign-off { margin-top: 40px; width: 100%; }
          .sign-col { width: 50%; vertical-align: top; }
        </style>
      </head>
      <body>
        <table class="header-table">
          <tr>
            <td>
              <div class="firm-title">JPNR CORPORATE CONSULTANT PVT LTD</div>
              <div class="firm-sub">Corporate Advisors & Management Consultants</div>
              <div class="firm-sub">Practice Management & Timesheet Intelligence Division</div>
            </td>
            <td class="report-meta">
              <strong>REPORT REF:</strong> JPNR-CORP-${Date.now().toString().slice(-6)}<br/>
              <strong>DATE GENERATED:</strong> ${dateStr}<br/>
              <strong>CLASSIFICATION:</strong> Confidential / Client Billing Audit
            </td>
          </tr>
        </table>

        <h2>1. EXECUTIVE BILLING & TIMESHEET SUMMARY</h2>
        <div class="summary-card">
          <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            <tr>
              <td><strong>Total Engagements Evaluated:</strong> ${filteredWorkCodes.length}</td>
              <td><strong>Total Billed Realization:</strong> ₹${totalBilled.toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td><strong>Unbilled Work-in-Progress (WIP):</strong> ₹${totalUnbilled.toLocaleString('en-IN')}</td>
              <td><strong>Total Recorded Work Hours:</strong> ${totalHours.toFixed(1)} hrs</td>
            </tr>
            <tr>
              <td><strong>Billable Hours:</strong> ${totalBillableHours.toFixed(1)} hrs (${totalHours > 0 ? ((totalBillableHours/totalHours)*100).toFixed(1) : 0}%)</td>
              <td><strong>Non-Billable Internal Hours:</strong> ${totalNonBillableHours.toFixed(1)} hrs</td>
            </tr>
            <tr>
              <td><strong>Work on Holiday / Weekend Hours:</strong> ${totalHolidayHours.toFixed(1)} hrs</td>
              <td><strong>Filter Applied:</strong> ${filters.status ? filters.status.toUpperCase() : 'ALL STATUSES'}</td>
            </tr>
          </table>
        </div>

        <h2>2. WORK CODES (BILLED & UN-BILLED ENGAGEMENTS)</h2>
        <p style="font-size: 12px; color: #475569; margin-top: 0;">
          <em>Note: Under JPNR policy, raising a fee bill without an approved Work Code is strictly prohibited.</em>
        </p>
        <table class="data-table">
          <thead>
            <tr>
              <th>Work Code</th>
              <th>Client Organization</th>
              <th>Department</th>
              <th>Partner</th>
              <th>Agreed Fee</th>
              <th>Status</th>
              <th>Total Hrs</th>
              <th>Billable Hrs</th>
              <th>Holiday Hrs</th>
              <th>Invoice Ref</th>
            </tr>
          </thead>
          <tbody>
            ${filteredWorkCodes.map(w => `
              <tr>
                <td><strong>${w.code}</strong></td>
                <td>${w.clientName}</td>
                <td>${w.department}</td>
                <td>${w.partnerName}</td>
                <td>₹${w.agreedFee.toLocaleString('en-IN')}</td>
                <td>
                  <span class="${w.status === 'billed' ? 'badge-billed' : (w.status === 'ongoing' ? 'badge-ongoing' : 'badge-unbilled')}">
                    ${w.status.toUpperCase()}
                  </span>
                </td>
                <td>${w.totalHoursBooked}</td>
                <td>${w.billableHoursBooked}</td>
                <td>${w.holidayHoursBooked}</td>
                <td>${w.invoiceNumber || 'Unbilled'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <h2>3. CLIENT ACCOUNT PORTFOLIO</h2>
        <table class="data-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Client Name</th>
              <th>Industry</th>
              <th>Primary Contact</th>
              <th>Contact Email</th>
              <th>Total Billed</th>
              <th>Unbilled WIP</th>
            </tr>
          </thead>
          <tbody>
            ${clients.map(c => `
              <tr>
                <td>${c.code}</td>
                <td><strong>${c.name}</strong></td>
                <td>${c.industry}</td>
                <td>${c.contactPerson}</td>
                <td>${c.contactEmail}</td>
                <td>₹${c.totalBilledAmount.toLocaleString('en-IN')}</td>
                <td>₹${c.unbilledAmount.toLocaleString('en-IN')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="sign-off">
          <table style="width: 100%; margin-top: 50px;">
            <tr>
              <td class="sign-col">
                <p>___________________________________</p>
                <p><strong>Prepared By:</strong> Practice Administration</p>
                <p>JPNR In-House Systems</p>
              </td>
              <td class="sign-col" style="text-align: right;">
                <p>___________________________________</p>
                <p><strong>Approved By:</strong> CA Vikas Singhania</p>
                <p>Director, JPNR Corporate Consultant Pvt Ltd</p>
              </td>
            </tr>
          </table>
        </div>
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff', docContent], {
      type: 'application/msword'
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `JPNR_Books_Client_Billing_Summary_${new Date().toISOString().split('T')[0]}.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}
