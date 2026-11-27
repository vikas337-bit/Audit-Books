import React, { useState, useRef, useEffect } from 'react';
import { 
  Upload, 
  FileSpreadsheet, 
  Download, 
  X, 
  Check, 
  AlertCircle, 
  Building2, 
  Tag, 
  Clock, 
  Users, 
  Database, 
  RotateCcw,
  Sparkles,
  FileCheck2,
  Trash2,
  Globe,
  Layers,
  ArrowRight,
  HelpCircle,
  FileText,
  FileCode,
  Table,
  CheckCircle2,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { Client, WorkCode, TimesheetEntry, UserProfile } from '../types';
import { ImportParserService, ParseResult, ExternalAppPreset } from '../services/importParser';
import { storageService } from '../services/storageService';

export type ImportTabType = 'clients' | 'workCodes' | 'timesheets' | 'users' | 'apps' | 'backup';

interface DataImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: ImportTabType | string;
  clients?: Client[];
  workCodes?: WorkCode[];
  timesheets?: TimesheetEntry[];
  users?: UserProfile[];
  existingClients?: Client[];
  existingWorkCodes?: WorkCode[];
  existingTimesheets?: TimesheetEntry[];
  existingUsers?: UserProfile[];
  currentUser?: UserProfile;
}

export const DataImportModal: React.FC<DataImportModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'clients',
  clients: propClients,
  workCodes: propWorkCodes,
  timesheets: propTimesheets,
  users: propUsers,
  existingClients,
  existingWorkCodes,
  existingTimesheets,
  existingUsers,
  currentUser
}) => {
  // Safe resolution with fallback to storageService
  const clients = propClients || existingClients || storageService.getClients() || [];
  const workCodes = propWorkCodes || existingWorkCodes || storageService.getWorkCodes() || [];
  const timesheets = propTimesheets || existingTimesheets || storageService.getTimesheets() || [];
  const users = propUsers || existingUsers || storageService.getUsers() || [];

  const [activeTab, setActiveTab] = useState<ImportTabType>(() => {
    if (typeof initialTab === 'string') {
      if (initialTab === 'work-codes' || initialTab === 'workCodes') return 'workCodes';
      if (['clients', 'workCodes', 'timesheets', 'users', 'apps', 'backup'].includes(initialTab)) {
        return initialTab as ImportTabType;
      }
    }
    return 'clients';
  });
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');

  // Synchronize when modal opens or initialTab changes
  useEffect(() => {
    if (isOpen) {
      let targetTab: ImportTabType = 'clients';
      if (typeof initialTab === 'string') {
        if (initialTab === 'work-codes' || initialTab === 'workCodes') {
          targetTab = 'workCodes';
        } else if (['clients', 'workCodes', 'timesheets', 'users', 'apps', 'backup'].includes(initialTab)) {
          targetTab = initialTab as ImportTabType;
        }
      }
      setActiveTab(targetTab);
      setRawText('');
      setPastedText('');
      setUploadedFileName('');
      setSuccessMessage(null);
      setErrorMessage(null);
    }
  }, [isOpen, initialTab]);
  
  // Input methods: 'file' (upload CSV/Excel/JSON/XML), 'paste' (from web / clipboard), 'apps' (presets)
  const [inputMode, setInputMode] = useState<'file' | 'paste' | 'apps'>('file');
  const [pastedText, setPastedText] = useState<string>('');
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [rawText, setRawText] = useState<string>('');
  const [detectedFormat, setDetectedFormat] = useState<string>('CSV / Delimited');
  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const [selectedAppId, setSelectedAppId] = useState<string>('zoho');
  
  // JSON Backup state
  const [backupJsonText, setBackupJsonText] = useState<string>('');
  
  // Status feedback
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const externalPresets = ImportParserService.getExternalAppPresets();

  if (!isOpen) return null;

  // Reset when tab changes
  const handleTabChange = (tab: ImportTabType) => {
    setActiveTab(tab);
    setRawText('');
    setPastedText('');
    setUploadedFileName('');
    setSuccessMessage(null);
    setErrorMessage(null);
  };

  // Download Sample Templates in different formats
  const handleDownloadTemplate = (type: 'clients' | 'workCodes' | 'timesheets' | 'users', format: 'csv' | 'xlsx' | 'json') => {
    if (format === 'csv') {
      const template = ImportParserService.getSampleTemplate(type);
      const blob = new Blob([template.content], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', template.filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else if (format === 'xlsx') {
      ImportParserService.downloadExcelTemplate(type);
    } else if (format === 'json') {
      ImportParserService.downloadJsonTemplate(type);
    }
  };

  // Process selected file (Handles .xlsx, .xls, .csv, .json, .xml, .tsv, .txt)
  const processSelectedFile = (file: File) => {
    setUploadedFileName(file.name);
    setSuccessMessage(null);
    setErrorMessage(null);

    const nameLower = file.name.toLowerCase();

    // 1. Binary Excel Spreadsheet (.xlsx, .xls)
    if (nameLower.endsWith('.xlsx') || nameLower.endsWith('.xls')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const buffer = e.target?.result as ArrayBuffer;
        if (buffer) {
          const { csvText } = ImportParserService.parseExcelBuffer(buffer, activeTab);
          if (csvText) {
            setRawText(csvText);
            setDetectedFormat('Microsoft Excel (.xlsx / .xls)');
            setSuccessMessage(`Loaded "${file.name}" spreadsheet successfully. Review parsed records below and click "Import to JPNR Portal".`);
          } else {
            setErrorMessage('Unable to extract data from this Excel spreadsheet. Please ensure it contains tabular rows.');
          }
        }
      };
      reader.onerror = () => {
        setErrorMessage('Failed to read Excel file. Please try saving as CSV and re-uploading.');
      };
      reader.readAsArrayBuffer(file);
      return;
    }

    // 2. Text / CSV / TSV / JSON / XML files
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setRawText(content);
      setSuccessMessage(`Loaded "${file.name}" successfully. Review parsed records below and click "Import to JPNR Portal".`);

      if (nameLower.endsWith('.json')) {
        setDetectedFormat('JSON Data');
        if (activeTab === 'backup') {
          setBackupJsonText(content);
        }
      } else if (nameLower.endsWith('.xml')) {
        setDetectedFormat('XML / Tally Prime Data');
      } else if (nameLower.endsWith('.tsv') || nameLower.endsWith('.txt')) {
        setDetectedFormat('Tab-Separated Values (TSV)');
      } else {
        setDetectedFormat('CSV (Comma-Separated)');
      }
    };
    reader.onerror = () => {
      setErrorMessage('Failed to read file from laptop. Please try another file or paste directly.');
    };
    reader.readAsText(file);
  };

  // Handle file input event
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
    if (e.target) {
      e.target.value = '';
    }
  };

  // Handle Drag & Drop
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  };

  // Handle loading sample data from an external app preset
  const handleLoadAppPresetSample = (preset: ExternalAppPreset) => {
    setSelectedAppId(preset.id);
    setActiveTab(preset.samplePayload.type);
    setInputMode('paste');
    setPastedText(preset.samplePayload.content);
    setRawText(preset.samplePayload.content);
    setUploadedFileName(`Sample data from ${preset.name}`);
    setDetectedFormat(`${preset.name} (${preset.samplePayload.format.toUpperCase()})`);
    setSuccessMessage(`Loaded ready-to-test sample payload from ${preset.name}. Review the preview table below and click "Import to JPNR Portal" to confirm.`);
  };

  // Handle choosing an external app to upload its exported file
  const handleSelectAppToUpload = (preset: ExternalAppPreset) => {
    setSelectedAppId(preset.id);
    setActiveTab(preset.samplePayload.type);
    setInputMode('file');
    setUploadedFileName('');
    setRawText('');
    setPastedText('');
    setErrorMessage(null);
    setSuccessMessage(`Switched to "${preset.samplePayload.type}" tab for ${preset.name}. Select your exported file to import.`);
    setTimeout(() => {
      fileInputRef.current?.click();
    }, 80);
  };

  const effectiveText = inputMode === 'paste' ? pastedText : rawText;

  // Real-time Preview computation
  let parsedPreview: ParseResult<any> | null = null;
  if (effectiveText && effectiveText.trim()) {
    try {
      if (activeTab === 'clients') {
        parsedPreview = ImportParserService.parseClients(effectiveText, users);
      } else if (activeTab === 'workCodes') {
        parsedPreview = ImportParserService.parseWorkCodes(effectiveText, clients, users);
      } else if (activeTab === 'timesheets') {
        parsedPreview = ImportParserService.parseTimesheets(effectiveText, users, clients, workCodes);
      } else if (activeTab === 'users') {
        parsedPreview = ImportParserService.parseUsers(effectiveText);
      }
    } catch (err) {
      console.error('Error calculating parsed preview:', err);
    }
  }

  // Execute Import into persistent storage
  const handleExecuteImport = () => {
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      if (activeTab === 'clients') {
        const res = ImportParserService.parseClients(effectiveText, users);
        if (!res.success || res.data.length === 0) {
          setErrorMessage(res.errors[0] || 'No valid client records parsed. Please check headers.');
          return;
        }
        const total = storageService.importClients(res.data, importMode);
        setSuccessMessage(`Successfully imported ${res.data.length} clients! Practice client directory now has ${total} clients.`);
      } else if (activeTab === 'workCodes') {
        const res = ImportParserService.parseWorkCodes(effectiveText, clients, users);
        if (!res.success || res.data.length === 0) {
          setErrorMessage(res.errors[0] || 'No valid work codes parsed. Please check headers.');
          return;
        }
        const total = storageService.importWorkCodes(res.data, importMode);
        setSuccessMessage(`Successfully imported ${res.data.length} projects / work codes! Directory now has ${total} active codes.`);
      } else if (activeTab === 'timesheets') {
        const res = ImportParserService.parseTimesheets(effectiveText, users, clients, workCodes);
        if (!res.success || res.data.length === 0) {
          setErrorMessage(res.errors[0] || 'No valid timesheet records parsed. Please check headers.');
          return;
        }
        const total = storageService.importTimesheets(res.data, importMode);
        setSuccessMessage(`Successfully imported ${res.data.length} timesheet records! Total logged timesheet entries: ${total}.`);
      } else if (activeTab === 'users') {
        const res = ImportParserService.parseUsers(effectiveText);
        if (!res.success || res.data.length === 0) {
          setErrorMessage(res.errors[0] || 'No valid staff records parsed. Please check headers.');
          return;
        }
        const total = storageService.importUsers(res.data, importMode);
        setSuccessMessage(`Successfully imported ${res.data.length} staff & partner profiles! Active team count: ${total}.`);
      } else if (activeTab === 'apps') {
        const preset = selectedPreset;
        const targetTab = preset.samplePayload.type;
        const payloadText = preset.samplePayload.content;

        if (targetTab === 'clients') {
          const res = ImportParserService.parseClients(payloadText, users);
          if (!res.success || res.data.length === 0) {
            setErrorMessage(res.errors[0] || 'Unable to parse sample data for clients.');
            return;
          }
          const total = storageService.importClients(res.data, importMode);
          setSuccessMessage(`Successfully imported ${res.data.length} sample clients from ${preset.name}! Client directory now has ${total} clients.`);
        } else if (targetTab === 'workCodes') {
          const res = ImportParserService.parseWorkCodes(payloadText, clients, users);
          if (!res.success || res.data.length === 0) {
            setErrorMessage(res.errors[0] || 'Unable to parse sample data for work codes.');
            return;
          }
          const total = storageService.importWorkCodes(res.data, importMode);
          setSuccessMessage(`Successfully imported ${res.data.length} sample work codes from ${preset.name}! Total active codes: ${total}.`);
        } else if (targetTab === 'timesheets') {
          const res = ImportParserService.parseTimesheets(payloadText, users, clients, workCodes);
          if (!res.success || res.data.length === 0) {
            setErrorMessage(res.errors[0] || 'Unable to parse sample data for timesheets.');
            return;
          }
          const total = storageService.importTimesheets(res.data, importMode);
          setSuccessMessage(`Successfully imported ${res.data.length} sample timesheet records from ${preset.name}! Total logged entries: ${total}.`);
        } else if (targetTab === 'users') {
          const res = ImportParserService.parseUsers(payloadText);
          if (!res.success || res.data.length === 0) {
            setErrorMessage(res.errors[0] || 'Unable to parse sample data for team.');
            return;
          }
          const total = storageService.importUsers(res.data, importMode);
          setSuccessMessage(`Successfully imported ${res.data.length} sample articles/employees from ${preset.name}! Active team count: ${total}.`);
        }
      } else if (activeTab === 'backup') {
        if (!backupJsonText.trim()) {
          setErrorMessage('Please select a JSON backup file or paste JSON payload to restore.');
          return;
        }
        const success = storageService.restoreFullBackup(backupJsonText);
        if (success) {
          setSuccessMessage('Full practice backup restored successfully! All portal data updated.');
        } else {
          setErrorMessage('Failed to restore backup. Invalid JSON schema or structure.');
        }
      }
    } catch (err: any) {
      setErrorMessage(`Import error: ${err.message || 'Failed to process import data.'}`);
    }
  };

  // Full System Export (JSON)
  const handleExportFullSystem = () => {
    const jsonStr = storageService.exportFullBackup();
    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `JPNR_Practice_Full_Backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Reset to Demo Data
  const handleResetDemoData = () => {
    if (window.confirm('Are you sure you want to reset the portal back to demo baseline data? Any newly added records will be replaced.')) {
      storageService.resetToDemoData();
      setSuccessMessage('Portal reset back to standard JPNR practice demo data successfully.');
    }
  };

  const selectedPreset = externalPresets.find(p => p.id === selectedAppId) || externalPresets[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div 
        id="jpnr-data-import-modal"
        className="relative w-full max-w-5xl max-h-[94vh] flex flex-col rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/80 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/30">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <span>Universal Data Import Center</span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                  CSV • Excel (.xlsx) • JSON • XML • Tally • Zoho • Apps
                </span>
              </h3>
              <p className="text-xs text-slate-500">
                Import data directly from other apps, websites, spreadsheets, or backup files with auto-detection.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Dataset Tabs */}
        <div className="flex items-center gap-1.5 px-6 pt-3 border-b border-slate-200 bg-white overflow-x-auto shrink-0">
          <button
            onClick={() => handleTabChange('clients')}
            className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'clients'
                ? 'border-blue-600 text-blue-600 bg-blue-50/50 rounded-t-lg'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Clients ({clients.length})</span>
          </button>

          <button
            onClick={() => handleTabChange('workCodes')}
            className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'workCodes'
                ? 'border-blue-600 text-blue-600 bg-blue-50/50 rounded-t-lg'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            <span>Projects / Work Codes ({workCodes.length})</span>
          </button>

          <button
            onClick={() => handleTabChange('timesheets')}
            className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'timesheets'
                ? 'border-blue-600 text-blue-600 bg-blue-50/50 rounded-t-lg'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Timesheets ({timesheets.length})</span>
          </button>

          <button
            onClick={() => handleTabChange('users')}
            className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'users'
                ? 'border-blue-600 text-blue-600 bg-blue-50/50 rounded-t-lg'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Team & Rates ({users.length})</span>
          </button>

          <button
            onClick={() => handleTabChange('apps')}
            className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'apps'
                ? 'border-blue-600 text-blue-600 bg-blue-50/50 rounded-t-lg'
                : 'border-transparent text-indigo-600 hover:text-indigo-900'
            }`}
          >
            <Globe className="w-3.5 h-3.5 text-indigo-600" />
            <span className="font-extrabold text-indigo-700">Import from Other Apps & Websites</span>
            <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-indigo-100 text-indigo-700 font-bold">New</span>
          </button>

          <button
            onClick={() => handleTabChange('backup')}
            className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'backup'
                ? 'border-blue-600 text-blue-600 bg-blue-50/50 rounded-t-lg'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>Full System Backup & Restore</span>
          </button>
        </div>

        {/* Scrollable Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Notifications */}
          {successMessage && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center justify-between gap-3 animate-in fade-in">
              <div className="flex items-center gap-2.5 min-w-0">
                <Check className="w-5 h-5 text-emerald-600 shrink-0" />
                <div className="text-xs font-semibold">{successMessage}</div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shrink-0 cursor-pointer shadow-2xs transition-all active:scale-95"
              >
                Done & View in Portal
              </button>
            </div>
          )}

          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 flex items-start gap-2.5 animate-in fade-in">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div className="text-xs font-semibold">{errorMessage}</div>
            </div>
          )}

          {/* TAB 1: OTHER APPS & WEBSITES CONNECTOR PRESETS */}
          {activeTab === 'apps' && (
            <div className="space-y-6">
              <div className="p-4 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/80">
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Globe className="w-4 h-4 text-blue-600" />
                  <span>Choose Your Source App or Website</span>
                </h4>
                <p className="text-xs text-slate-600 mt-1">
                  Select where your data currently lives. You can export a CSV or Excel spreadsheet from that app and upload it, or test immediately with pre-mapped sample data.
                </p>
              </div>

              {/* Grid of Other Apps & Websites */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {externalPresets.map((preset) => {
                  const isSelected = selectedAppId === preset.id;
                  return (
                    <div 
                      key={preset.id}
                      onClick={() => setSelectedAppId(preset.id)}
                      className={`p-4 rounded-xl border transition-all cursor-pointer text-left relative flex flex-col justify-between ${
                        isSelected 
                          ? 'border-blue-600 bg-blue-50/40 ring-2 ring-blue-500/20 shadow-xs' 
                          : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50/50'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                            {preset.name}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                            {preset.category}
                          </span>
                        </div>

                        <p className="text-[11px] text-slate-600 leading-relaxed mb-3">
                          {preset.description}
                        </p>

                        <div className="flex flex-wrap gap-1 mb-3">
                          {preset.supportedFormats.map((fmt) => (
                            <span key={fmt} className="text-[9px] font-mono font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                              {fmt}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs gap-2">
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleLoadAppPresetSample(preset);
                            }}
                            className="text-blue-600 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <span>Try Sample Data</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                          <span className="text-slate-300">|</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectAppToUpload(preset);
                            }}
                            className="text-slate-600 hover:text-indigo-600 font-bold flex items-center gap-1 cursor-pointer"
                            title={`Upload actual export file from ${preset.name}`}
                          >
                            <Upload className="w-3 h-3 text-indigo-500" />
                            <span>Upload File</span>
                          </button>
                        </div>

                        <span className="text-[10px] text-slate-400">
                          Maps to {preset.targetTabs.join(', ')}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Selected App Detailed Instructions Card */}
              {selectedPreset && (
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/80 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <h5 className="text-xs font-bold text-slate-800 flex items-center gap-2">
                      <HelpCircle className="w-4 h-4 text-blue-600" />
                      <span>How to export from {selectedPreset.name}:</span>
                    </h5>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSelectAppToUpload(selectedPreset)}
                        className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors shadow-2xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Upload {selectedPreset.name} File</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleLoadAppPresetSample(selectedPreset)}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition-colors shadow-2xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Load Sample {selectedPreset.name} Data</span>
                      </button>
                    </div>
                  </div>
                  <div className="p-3 bg-white rounded-lg border border-slate-200 text-xs text-slate-700 font-medium">
                    {selectedPreset.exportInstructions}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB CONTENT: STANDARD DATASETS (Clients, Work Codes, Timesheets, Users) */}
          {activeTab !== 'backup' && activeTab !== 'apps' && (
            <>
              {/* Header Action Bar: Download templates and Mode selection */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-700">Import Mode:</span>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs shadow-2xs">
                    <button
                      type="button"
                      onClick={() => setImportMode('append')}
                      className={`px-3 py-1 rounded-md font-semibold transition-all ${
                        importMode === 'append'
                          ? 'bg-blue-600 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      title="Keep existing entries and append/update imported rows"
                    >
                      Append & Merge
                    </button>
                    <button
                      type="button"
                      onClick={() => setImportMode('replace')}
                      className={`px-3 py-1 rounded-md font-semibold transition-all ${
                        importMode === 'replace'
                          ? 'bg-amber-600 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      title="Replace current dataset with the imported records"
                    >
                      Replace Existing Dataset
                    </button>
                  </div>
                </div>

                {/* Multi-Format Download Template Options */}
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-[11px] text-slate-500 font-medium mr-1">Download Template:</span>
                  <button
                    type="button"
                    onClick={() => handleDownloadTemplate(activeTab as any, 'csv')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold transition-colors shadow-2xs"
                    title="Download template as CSV"
                  >
                    <FileText className="w-3 h-3 text-emerald-600" />
                    <span>.CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadTemplate(activeTab as any, 'xlsx')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold transition-colors shadow-2xs"
                    title="Download template as Excel (.xlsx)"
                  >
                    <FileSpreadsheet className="w-3 h-3 text-emerald-600" />
                    <span>Excel (.xlsx)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadTemplate(activeTab as any, 'json')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold transition-colors shadow-2xs"
                    title="Download template as JSON"
                  >
                    <FileCode className="w-3 h-3 text-blue-600" />
                    <span>JSON</span>
                  </button>
                </div>
              </div>

              {/* Input Method Toggle: File vs Paste */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-800">
                    Input Source:
                  </span>
                  {detectedFormat && (uploadedFileName || pastedText) && (
                    <span className="text-[10px] font-semibold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200">
                      Format: {detectedFormat}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setInputMode('file')}
                    className={`px-3 py-1 rounded-md font-semibold transition-all ${
                      inputMode === 'file'
                        ? 'bg-slate-900 text-white shadow-2xs'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Upload File (.xlsx, .csv, .json, .xml)
                  </button>
                  <button
                    type="button"
                    onClick={() => setInputMode('paste')}
                    className={`px-3 py-1 rounded-md font-semibold transition-all ${
                      inputMode === 'paste'
                        ? 'bg-slate-900 text-white shadow-2xs'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Paste from Web / Excel
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('apps')}
                    className="px-3 py-1 rounded-md font-semibold text-blue-600 hover:bg-blue-50 border border-blue-200"
                  >
                    Presets from Other Apps
                  </button>
                </div>
              </div>

              {/* Dropzone or Paste Box */}
              {inputMode === 'file' ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragOver(true);
                  }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                    isDragOver
                      ? 'border-blue-500 bg-blue-50/60 scale-[1.005]'
                      : 'border-slate-300 hover:border-blue-400 bg-slate-50/50 hover:bg-blue-50/20'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv, .xlsx, .xls, .json, .xml, .tsv, .txt"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mx-auto mb-3">
                    <FileSpreadsheet className="w-6 h-6" />
                  </div>
                  {uploadedFileName ? (
                    <div>
                      <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md border border-blue-200">
                        Selected: {uploadedFileName}
                      </span>
                      <p className="text-[11px] text-slate-500 mt-2">
                        Click or drag another file to replace
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        Drag and drop your file here, or browse from laptop
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Supports <span className="font-semibold text-slate-700">Excel (.xlsx, .xls)</span>, <span className="font-semibold text-slate-700">CSV</span>, <span className="font-semibold text-slate-700">JSON</span>, <span className="font-semibold text-slate-700">XML (Tally)</span>, and <span className="font-semibold text-slate-700">TSV</span>.
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>Copy cells from Google Sheets, Microsoft Excel web, or any web table, and paste below:</span>
                    <button
                      type="button"
                      onClick={() => setPastedText('')}
                      className="text-slate-400 hover:text-slate-600 font-medium"
                    >
                      Clear text
                    </button>
                  </div>
                  <textarea
                    rows={6}
                    value={pastedText}
                    onChange={(e) => {
                      setPastedText(e.target.value);
                      if (e.target.value.startsWith('{') || e.target.value.startsWith('[')) {
                        setDetectedFormat('JSON Data');
                      } else if (e.target.value.startsWith('<')) {
                        setDetectedFormat('XML / Tally Data');
                      } else if (e.target.value.includes('\t')) {
                        setDetectedFormat('Tab-Delimited (Google Sheets / Excel paste)');
                      } else {
                        setDetectedFormat('CSV / Delimited');
                      }
                    }}
                    placeholder="Paste CSV, TSV (copied from Google Sheets or Excel), JSON, or XML here..."
                    className="w-full font-mono text-xs p-3 rounded-xl border border-slate-300 text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500 bg-white"
                  />
                </div>
              )}

              {/* Real-time Parsed Preview */}
              {parsedPreview && parsedPreview.totalRows > 0 && (
                <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs">
                    <div className="flex items-center gap-2">
                      <FileCheck2 className="w-4 h-4 text-emerald-600" />
                      <span className="font-bold text-slate-800">
                        Data Preview: {parsedPreview.validRows} valid records detected
                      </span>
                    </div>
                    <span className="text-slate-500 text-[11px]">
                      Recognized columns: {parsedPreview.recognizedFields.map(f => f.key).join(', ')}
                    </span>
                  </div>

                  {parsedPreview.missingFields.length > 0 && (
                    <div className="p-3 bg-amber-50 border-b border-amber-200 text-amber-800 text-xs">
                      <strong>Note:</strong> Missing standard column: {parsedPreview.missingFields.join(', ')}. Default practice values will be applied.
                    </div>
                  )}

                  <div className="max-h-56 overflow-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-slate-600 font-bold uppercase tracking-wider text-[10px] sticky top-0">
                        <tr>
                          {parsedPreview.recognizedFields.slice(0, 6).map((f) => (
                            <th key={f.key} className="py-2 px-3">{f.key}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {parsedPreview.data.slice(0, 5).map((item: any, i: number) => (
                          <tr key={i} className="hover:bg-slate-50">
                            {activeTab === 'clients' && (
                              <>
                                <td className="py-2 px-3 font-semibold text-slate-900">{item.name}</td>
                                <td className="py-2 px-3 font-mono">{item.code}</td>
                                <td className="py-2 px-3">{item.groupName}</td>
                                <td className="py-2 px-3">{item.industry}</td>
                                <td className="py-2 px-3 font-mono">{item.pan}</td>
                                <td className="py-2 px-3 font-mono">{item.gstin}</td>
                              </>
                            )}
                            {activeTab === 'workCodes' && (
                              <>
                                <td className="py-2 px-3 font-mono font-bold text-blue-700">{item.code}</td>
                                <td className="py-2 px-3 font-semibold text-slate-900">{item.title}</td>
                                <td className="py-2 px-3">{item.clientName}</td>
                                <td className="py-2 px-3">{item.department}</td>
                                <td className="py-2 px-3 font-mono font-semibold">₹{item.agreedFee?.toLocaleString('en-IN')}</td>
                                <td className="py-2 px-3 font-mono">{item.budgetedHours}h</td>
                              </>
                            )}
                            {activeTab === 'timesheets' && (
                              <>
                                <td className="py-2 px-3 font-mono font-bold">{item.date}</td>
                                <td className="py-2 px-3 font-semibold">{item.userName}</td>
                                <td className="py-2 px-3 font-mono text-blue-600">{item.workCode}</td>
                                <td className="py-2 px-3 font-mono font-bold">{item.hours}h</td>
                                <td className="py-2 px-3 max-w-xs truncate">{item.description}</td>
                              </>
                            )}
                            {activeTab === 'users' && (
                              <>
                                <td className="py-2 px-3 font-semibold text-slate-900">{item.name}</td>
                                <td className="py-2 px-3 font-mono">{item.email}</td>
                                <td className="py-2 px-3">{item.designation}</td>
                                <td className="py-2 px-3 font-mono">₹{item.ratePerHour}/hr</td>
                              </>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {parsedPreview.data.length > 5 && (
                    <div className="p-2 text-center text-[11px] text-slate-500 bg-slate-50 border-t border-slate-200">
                      + Showing first 5 of {parsedPreview.data.length} records to be imported
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* TAB CONTENT: FULL SYSTEM BACKUP & RESTORE */}
          {activeTab === 'backup' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Export Card */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                  <div className="flex items-center gap-2">
                    <Download className="w-4 h-4 text-blue-600" />
                    <h4 className="text-sm font-bold text-slate-900">1. Download Complete Backup</h4>
                  </div>
                  <p className="text-xs text-slate-500">
                    Export all Clients, Work Codes, Timesheet Entries, Staff, Tasks, and Settings as a single portable JSON file onto your laptop.
                  </p>
                  <button
                    type="button"
                    onClick={handleExportFullSystem}
                    className="w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Full Backup JSON</span>
                  </button>
                </div>

                {/* Reset to Baseline Card */}
                <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/50 space-y-3">
                  <div className="flex items-center gap-2">
                    <RotateCcw className="w-4 h-4 text-amber-700" />
                    <h4 className="text-sm font-bold text-amber-900">Reset Demo Baseline</h4>
                  </div>
                  <p className="text-xs text-amber-700">
                    Restore the preloaded sample firm data with standard test clients, audit codes, and practice benchmarks.
                  </p>
                  <button
                    type="button"
                    onClick={handleResetDemoData}
                    className="w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border border-amber-300 bg-white hover:bg-amber-100/70 text-amber-900 text-xs font-bold transition-all"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-amber-700" />
                    <span>Restore Demo Data</span>
                  </button>
                </div>
              </div>

              {/* Restore from JSON Box */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800">
                    Restore Full Practice Database from Backup File (.json):
                  </label>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs text-blue-600 font-bold hover:underline"
                  >
                    Browse JSON from laptop
                  </button>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <textarea
                  rows={6}
                  value={backupJsonText}
                  onChange={(e) => setBackupJsonText(e.target.value)}
                  placeholder="Paste JSON backup payload or browse file from your laptop..."
                  className="w-full font-mono text-xs p-3 rounded-xl border border-slate-300 text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500 bg-white"
                />
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-slate-200 bg-slate-50 shrink-0">
          <div className="text-xs text-slate-500">
            {activeTab !== 'backup' && activeTab !== 'apps' && parsedPreview && parsedPreview.data.length > 0 ? (
              <span>Ready to import <strong>{parsedPreview.data.length}</strong> records ({importMode === 'replace' ? 'Replace Mode' : 'Append Mode'})</span>
            ) : activeTab === 'apps' ? (
              <span>Selected <strong>{selectedPreset.name}</strong> ({selectedPreset.category}). Click "Import Sample" or "Upload File" above.</span>
            ) : (
              <span>Select file, paste data, or pick an app preset above</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleExecuteImport}
              disabled={activeTab === 'apps' ? false : activeTab !== 'backup' ? (!parsedPreview || parsedPreview.data.length === 0) : !backupJsonText.trim()}
              className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{activeTab === 'apps' ? `Import ${selectedPreset.name} Sample` : 'Import to JPNR Portal'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
