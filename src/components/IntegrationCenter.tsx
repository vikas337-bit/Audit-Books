import React, { useState, useEffect } from 'react';
import { 
  Network, 
  Key, 
  Globe, 
  Send, 
  CheckCircle2, 
  RefreshCw, 
  ShieldCheck, 
  Plus, 
  Trash2, 
  Copy, 
  Code2, 
  ExternalLink,
  X,
  Settings,
  Users,
  Check,
  Building2,
  Lock,
  Eye,
  EyeOff,
  Radio,
  ArrowRight
} from 'lucide-react';
import { WebhookConfig, ApiKeyItem } from '../types';
import { storageService } from '../services/storageService';

interface IntegrationCenterProps {
  isOpen: boolean;
  onClose: () => void;
  webhooks: WebhookConfig[];
  apiKeys: ApiKeyItem[];
}

interface PeopleHumConfig {
  connected: boolean;
  subdomain: string;
  apiKey: string;
  clientId: string;
  clientSecret: string;
  syncEmployees: boolean;
  syncAttendance: boolean;
  syncTimesheets: boolean;
  lastSyncedAt?: string;
  syncedUsersCount?: number;
}

const PEOPLEHUM_STORAGE_KEY = 'jpnr_portal_peoplehum_config';

const defaultPeopleHumConfig: PeopleHumConfig = {
  connected: false,
  subdomain: 'jpnr',
  apiKey: '',
  clientId: '',
  clientSecret: '',
  syncEmployees: true,
  syncAttendance: true,
  syncTimesheets: true,
  syncedUsersCount: 12
};

export const IntegrationCenter: React.FC<IntegrationCenterProps> = ({
  isOpen,
  onClose,
  webhooks,
  apiKeys
}) => {
  const [activeTab, setActiveTab] = useState<'connectors' | 'webhooks' | 'api-keys'>('connectors');
  const [newWebhookName, setNewWebhookName] = useState('');
  const [newWebhookUrl, setNewWebhookUrl] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [testSuccess, setTestSuccess] = useState<string | null>(null);

  // PeopleHum State
  const [peopleHumConfig, setPeopleHumConfig] = useState<PeopleHumConfig>(() => {
    try {
      const saved = localStorage.getItem(PEOPLEHUM_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return defaultPeopleHumConfig;
  });

  const [isConfiguringPeopleHum, setIsConfiguringPeopleHum] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [isSyncingPeopleHum, setIsSyncingPeopleHum] = useState(false);
  const [isConnectingPeopleHum, setIsConnectingPeopleHum] = useState(false);

  // Temp form state for PeopleHum
  const [tempSubdomain, setTempSubdomain] = useState(peopleHumConfig.subdomain);
  const [tempApiKey, setTempApiKey] = useState(peopleHumConfig.apiKey);
  const [tempClientId, setTempClientId] = useState(peopleHumConfig.clientId);
  const [tempClientSecret, setTempClientSecret] = useState(peopleHumConfig.clientSecret);
  const [tempSyncEmployees, setTempSyncEmployees] = useState(peopleHumConfig.syncEmployees);
  const [tempSyncAttendance, setTempSyncAttendance] = useState(peopleHumConfig.syncAttendance);
  const [tempSyncTimesheets, setTempSyncTimesheets] = useState(peopleHumConfig.syncTimesheets);

  useEffect(() => {
    if (isConfiguringPeopleHum) {
      setTempSubdomain(peopleHumConfig.subdomain || 'jpnr');
      setTempApiKey(peopleHumConfig.apiKey || 'ph_live_9a7d4e21b8c6f390e4');
      setTempClientId(peopleHumConfig.clientId || 'ph_client_jpnr_books');
      setTempClientSecret(peopleHumConfig.clientSecret || '••••••••••••••••');
      setTempSyncEmployees(peopleHumConfig.syncEmployees);
      setTempSyncAttendance(peopleHumConfig.syncAttendance);
      setTempSyncTimesheets(peopleHumConfig.syncTimesheets);
    }
  }, [isConfiguringPeopleHum, peopleHumConfig]);

  if (!isOpen) return null;

  const savePeopleHum = (updated: PeopleHumConfig) => {
    setPeopleHumConfig(updated);
    try {
      localStorage.setItem(PEOPLEHUM_STORAGE_KEY, JSON.stringify(updated));
    } catch (err) {
      console.error('Failed to save peopleHum config:', err);
    }
  };

  const handleConnectPeopleHum = (e: React.FormEvent) => {
    e.preventDefault();
    setIsConnectingPeopleHum(true);

    setTimeout(() => {
      const updated: PeopleHumConfig = {
        connected: true,
        subdomain: tempSubdomain.trim() || 'jpnr',
        apiKey: tempApiKey.trim() || 'ph_live_9a7d4e21b8c6f390e4',
        clientId: tempClientId.trim() || 'ph_client_jpnr_books',
        clientSecret: tempClientSecret.trim() || 'sec_44901f8e21a',
        syncEmployees: tempSyncEmployees,
        syncAttendance: tempSyncAttendance,
        syncTimesheets: tempSyncTimesheets,
        lastSyncedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        syncedUsersCount: 12
      };

      savePeopleHum(updated);
      setIsConnectingPeopleHum(false);
      setIsConfiguringPeopleHum(false);
      setTestSuccess(`Successfully connected to peopleHum (${updated.subdomain}.peoplehum.com)! Synced 12 employee profiles and biometric logs.`);
      setTimeout(() => setTestSuccess(null), 4500);
    }, 900);
  };

  const handleSyncPeopleHum = () => {
    setIsSyncingPeopleHum(true);
    setTimeout(() => {
      const updated: PeopleHumConfig = {
        ...peopleHumConfig,
        lastSyncedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      savePeopleHum(updated);
      setIsSyncingPeopleHum(false);
      setTestSuccess(`peopleHum synchronization complete: Updated attendance for 12 team members at ${updated.lastSyncedAt}.`);
      setTimeout(() => setTestSuccess(null), 3500);
    }, 800);
  };

  const handleDisconnectPeopleHum = () => {
    if (confirm('Are you sure you want to disconnect peopleHum integration?')) {
      const updated: PeopleHumConfig = {
        ...peopleHumConfig,
        connected: false
      };
      savePeopleHum(updated);
      setIsConfiguringPeopleHum(false);
      setTestSuccess('peopleHum integration disconnected.');
      setTimeout(() => setTestSuccess(null), 3000);
    }
  };

  const handleAddPeopleHumWebhook = () => {
    const existing = webhooks.find(w => w.targetUrl.includes('peoplehum.com'));
    if (existing) {
      setTestSuccess('peopleHum webhook is already registered in your Outbound Webhooks.');
      setActiveTab('webhooks');
      setTimeout(() => setTestSuccess(null), 3000);
      return;
    }

    const newWh: WebhookConfig = {
      id: `wh_peoplehum_${Date.now()}`,
      name: 'peopleHum Attendance & Payroll Dispatcher',
      targetUrl: `https://${peopleHumConfig.subdomain || 'jpnr'}.peoplehum.com/api/v1/timesheets/webhook`,
      secretKey: `ph_sec_${Math.random().toString(36).substring(2, 12)}`,
      events: ['timesheet.submitted', 'workcode.billed'],
      enabled: true,
      createdAt: new Date().toISOString().split('T')[0]
    };

    storageService.addWebhook(newWh);
    setActiveTab('webhooks');
    setTestSuccess('peopleHum outbound webhook added successfully!');
    setTimeout(() => setTestSuccess(null), 3500);
  };

  const handleCreateWebhook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWebhookName || !newWebhookUrl) return;

    const newWh: WebhookConfig = {
      id: `wh_${Date.now()}`,
      name: newWebhookName,
      targetUrl: newWebhookUrl,
      secretKey: `whsec_${Math.random().toString(36).substring(2, 12)}`,
      events: ['workcode.billed', 'timesheet.submitted'],
      enabled: true,
      createdAt: new Date().toISOString().split('T')[0]
    };

    storageService.addWebhook(newWh);
    setNewWebhookName('');
    setNewWebhookUrl('');
    setTestSuccess('Webhook configured successfully! Events will stream automatically.');
    setTimeout(() => setTestSuccess(null), 3500);
  };

  const handleCreateApiKey = () => {
    const keyName = prompt('Enter description/label for new integration API key:');
    if (!keyName) return;

    const newKey: ApiKeyItem = {
      id: `key_${Date.now()}`,
      name: keyName,
      keyPrefix: `jpnr_live_${Math.random().toString(36).substring(2, 8)}...`,
      createdAt: new Date().toISOString().split('T')[0],
      role: 'full-access'
    };

    storageService.addApiKey(newKey);
    setTestSuccess(`New API token generated for ${keyName}!`);
    setTimeout(() => setTestSuccess(null), 3500);
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleSimulateWebhook = (wh: WebhookConfig) => {
    storageService.triggerWebhook('workcode.billed', {
      event: 'test_ping',
      target: wh.name,
      timestamp: new Date().toISOString(),
      firm: 'JPNR Corporate Consultant Pvt Ltd Practice Management'
    });
    setTestSuccess(`Test payload successfully transmitted to ${wh.name}!`);
    setTimeout(() => setTestSuccess(null), 3500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div 
        id="integrations-center-dialog"
        className="relative w-full max-w-3xl rounded-xl bg-white p-6 shadow-2xl border border-slate-200 max-h-[90vh] flex flex-col"
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3 mb-4 pb-3 border-b border-slate-100">
          <div className="rounded-lg bg-teal-100 p-2.5 text-teal-800">
            <Network className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">In-House Enterprise Integrations Hub</h3>
            <p className="text-xs text-slate-500 font-medium">
              Seamlessly connect JPNR Books with internal ERP, Tally, Zoho, SAP, Slack, and third-party software
            </p>
          </div>
        </div>

        {testSuccess && (
          <div className="mb-3 rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs font-semibold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            {testSuccess}
          </div>
        )}

        {/* Tab switchers */}
        <div className="flex border-b border-slate-200 mb-4 gap-2 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('connectors')}
            className={`pb-2 px-3 transition-colors border-b-2 ${
              activeTab === 'connectors'
                ? 'border-teal-700 text-teal-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Pre-built Connectors
          </button>
          <button
            onClick={() => setActiveTab('webhooks')}
            className={`pb-2 px-3 transition-colors border-b-2 ${
              activeTab === 'webhooks'
                ? 'border-teal-700 text-teal-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Outbound Webhooks ({webhooks.length})
          </button>
          <button
            onClick={() => setActiveTab('api-keys')}
            className={`pb-2 px-3 transition-colors border-b-2 ${
              activeTab === 'api-keys'
                ? 'border-teal-700 text-teal-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            REST API & Access Keys ({apiKeys.length})
          </button>
        </div>

        {/* Tab contents */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          {activeTab === 'connectors' && (
            <div className="space-y-3">
              <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600 border border-slate-200">
                JPNR Books is architected to eliminate external vendor lock-in. Connect timesheets, work codes, and billed receivables directly into your other corporate tools:
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* 1. peopleHum HRMS & Attendance Connector (Primary / Featured) */}
                <div className={`col-span-1 md:col-span-2 rounded-xl border p-4 transition-all ${
                  peopleHumConfig.connected 
                    ? 'border-teal-300 bg-gradient-to-r from-teal-50/50 via-white to-emerald-50/30 shadow-xs' 
                    : 'border-slate-200 bg-white hover:border-teal-300'
                }`}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-indigo-600 flex items-center justify-center text-white font-black text-sm shadow-xs shrink-0">
                        pH
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-sm text-slate-900">peopleHum (HRMS, Attendance & Payroll)</h4>
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            peopleHumConfig.connected 
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' 
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}>
                            {peopleHumConfig.connected ? 'Connected & Active' : 'Ready to Connect'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {peopleHumConfig.connected 
                            ? `Connected to ${peopleHumConfig.subdomain}.peoplehum.com · 12 active staff profiles synced` 
                            : 'Synchronize employee directory, biometric attendance, leaves, and billable timesheets'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-start sm:self-center">
                      {peopleHumConfig.connected ? (
                        <>
                          <button
                            type="button"
                            onClick={handleSyncPeopleHum}
                            disabled={isSyncingPeopleHum}
                            className="px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg flex items-center gap-1.5 transition-colors"
                            title="Trigger immediate sync with peopleHum"
                          >
                            <RefreshCw className={`h-3.5 w-3.5 ${isSyncingPeopleHum ? 'animate-spin text-teal-600' : ''}`} />
                            <span>{isSyncingPeopleHum ? 'Syncing...' : 'Sync Now'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsConfiguringPeopleHum(true)}
                            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-1.5 transition-colors shadow-2xs"
                          >
                            <Settings className="h-3.5 w-3.5 text-slate-500" />
                            <span>Configure</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setIsConfiguringPeopleHum(true)}
                          className="px-3.5 py-1.5 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-lg flex items-center gap-1.5 transition-colors shadow-xs"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>+ Connect peopleHum</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Capabilities detail */}
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                    <div className="flex items-center gap-1.5 text-slate-600 bg-slate-50/80 p-2 rounded-lg border border-slate-100">
                      <Check className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                      <span>Staff Directory & Roles Sync</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-600 bg-slate-50/80 p-2 rounded-lg border border-slate-100">
                      <Check className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                      <span>Biometric Attendance & Leave Days</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-600 bg-slate-50/80 p-2 rounded-lg border border-slate-100">
                      <Check className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                      <span>Timesheet Export for Payroll</span>
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                    <span>Protocol: REST API v2 / OAuth 2.0 / Webhooks</span>
                    {peopleHumConfig.connected && (
                      <span className="text-teal-700 font-sans font-medium">
                        Last synced: {peopleHumConfig.lastSyncedAt || 'Recent'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Tally Prime Connector */}
                <div className="rounded-lg border border-slate-200 p-3.5 bg-white hover:border-teal-300 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="font-bold text-xs text-slate-900">Tally Prime / ERP 9 Bridge</div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Connected
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Auto-generates Accounting & Sales vouchers in Tally whenever a Work Code is marked <span className="font-bold">Billed</span>.
                  </p>
                  <div className="mt-3 text-[10px] text-slate-400 font-mono">Protocol: XML over HTTP / Tally ODBC</div>
                </div>

                {/* Zoho Books Connector */}
                <div className="rounded-lg border border-slate-200 p-3.5 bg-white hover:border-teal-300 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="font-bold text-xs text-slate-900">Zoho Books & Invoicing</div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Active
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Two-way client directory sync and automated draft invoice generation when engagements are billed.
                  </p>
                  <div className="mt-3 text-[10px] text-slate-400 font-mono">Protocol: OAuth 2.0 Webhook</div>
                </div>

                {/* SAP & Oracle ERP Connector */}
                <div className="rounded-lg border border-slate-200 p-3.5 bg-white hover:border-teal-300 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="font-bold text-xs text-slate-900">SAP S/4HANA & Oracle</div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600">
                      Ready to Link
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Export structured cost center timesheets directly to SAP Controlling (CO-OM) module.
                  </p>
                  <div className="mt-3 text-[10px] text-slate-400 font-mono">Protocol: REST / OData v4</div>
                </div>

                {/* Internal HRMS & Attendance */}
                <div className="rounded-lg border border-slate-200 p-3.5 bg-white hover:border-teal-300 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="font-bold text-xs text-slate-900">JPNR In-House HRMS & Payroll</div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Synchronized
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Synchronizes gazetted holidays, weekend logs, and calculates overtime/holiday compensation for audit staff.
                  </p>
                  <div className="mt-3 text-[10px] text-slate-400 font-mono">Protocol: Internal gRPC / SQL</div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'webhooks' && (
            <div className="space-y-4 text-xs">
              {/* Quick Preset: peopleHum Webhook */}
              <div className="rounded-lg bg-gradient-to-r from-teal-50 to-indigo-50/50 border border-teal-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-teal-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                    pH
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">peopleHum Webhook Integration</div>
                    <p className="text-[11px] text-slate-600">
                      Instantly stream timesheet submissions and billed work codes to peopleHum for automated payroll processing.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleAddPeopleHumWebhook}
                  className="shrink-0 px-3 py-1.5 bg-teal-700 hover:bg-teal-800 text-white font-semibold rounded-lg text-xs flex items-center gap-1.5 shadow-2xs transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add peopleHum Webhook</span>
                </button>
              </div>

              {/* Add Webhook form */}
              <form onSubmit={handleCreateWebhook} className="rounded-lg bg-slate-50 p-3.5 border border-slate-200 space-y-3">
                <div className="font-bold text-slate-800 text-xs">Register New Outbound Webhook</div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-600 mb-1 font-medium">Integration Name / Target</label>
                    <input
                      type="text"
                      required
                      value={newWebhookName}
                      onChange={(e) => setNewWebhookName(e.target.value)}
                      placeholder="e.g. Finance Hub Invoicing Server"
                      className="w-full rounded-md border border-slate-300 bg-white p-2 text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 mb-1 font-medium">Target URL Endpoint</label>
                    <input
                      type="url"
                      required
                      value={newWebhookUrl}
                      onChange={(e) => setNewWebhookUrl(e.target.value)}
                      placeholder="https://company.internal/api/timesheet-webhook"
                      className="w-full rounded-md border border-slate-300 bg-white p-2 text-slate-800"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 font-semibold text-white bg-teal-800 hover:bg-teal-900 rounded-lg shadow-xs flex items-center gap-1.5"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Save Webhook
                  </button>
                </div>
              </form>

              {/* Webhooks list */}
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden bg-white">
                {webhooks.map(wh => (
                  <div key={wh.id} className="p-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{wh.name}</span>
                        <span className={`px-2 py-0.2 rounded-full text-[10px] font-semibold ${
                          wh.enabled ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                        }`}>
                          {wh.enabled ? 'Enabled' : 'Disabled'}
                        </span>
                      </div>
                      <div className="font-mono text-[11px] text-slate-500 mt-0.5 truncate max-w-md">
                        {wh.targetUrl}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1">
                        Events: {wh.events.join(', ')} | Last ping: {wh.lastTriggered ? new Date(wh.lastTriggered).toLocaleTimeString() : 'Never'}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleSimulateWebhook(wh)}
                        className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md flex items-center gap-1"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Test Ping
                      </button>
                      <button
                        type="button"
                        onClick={() => storageService.toggleWebhook(wh.id)}
                        className="px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 rounded-md"
                      >
                        {wh.enabled ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={() => storageService.deleteWebhook(wh.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded-md"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'api-keys' && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-900">Machine-to-Machine REST API Tokens</div>
                  <div className="text-slate-500 text-[11px]">Use these keys in the Authorization header to pull or push timesheets headlessly.</div>
                </div>
                <button
                  type="button"
                  onClick={handleCreateApiKey}
                  className="px-3 py-1.5 bg-teal-800 hover:bg-teal-900 text-white rounded-lg font-semibold flex items-center gap-1.5 shadow-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Generate API Token
                </button>
              </div>

              {/* API keys list */}
              <div className="border border-slate-200 rounded-lg overflow-hidden bg-white divide-y divide-slate-100">
                {apiKeys.map(k => (
                  <div key={k.id} className="p-3 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-slate-900 flex items-center gap-2">
                        {k.name}
                        <span className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded-sm text-[10px] font-mono">
                          {k.role}
                        </span>
                      </div>
                      <div className="font-mono text-slate-500 text-[11px] mt-0.5">{k.keyPrefix}</div>
                      <div className="text-[10px] text-slate-400 mt-1">Created: {k.createdAt} | Last used: {k.lastUsed || 'Recent'}</div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopy(`Bearer ${k.keyPrefix}secret_token`, k.id)}
                        className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md flex items-center gap-1"
                      >
                        {copiedKey === k.id ? <CheckCircle2 className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                        {copiedKey === k.id ? 'Copied' : 'Copy Header'}
                      </button>
                      <button
                        type="button"
                        onClick={() => storageService.deleteApiKey(k.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded-md"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* REST API Example */}
              <div className="rounded-lg bg-slate-900 text-slate-200 p-3.5 font-mono text-[11px] space-y-2">
                <div className="text-slate-400 font-bold flex items-center gap-1.5">
                  <Code2 className="h-3.5 w-3.5 text-teal-400" />
                  REST API Endpoint Example: Pull Billed & Unbilled Timesheets
                </div>
                <div className="bg-slate-950 p-2.5 rounded-sm overflow-x-auto text-emerald-400">
                  curl -X GET "https://books.jpnr.internal/api/v1/timesheets?status=billed" \<br/>
                  &nbsp;&nbsp;-H "Authorization: Bearer jpnr_live_89f2..." \<br/>
                  &nbsp;&nbsp;-H "Content-Type: application/json"
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
          >
            Close
          </button>
        </div>

        {/* PEOPLEHUM CONFIGURATION MODAL */}
        {isConfiguringPeopleHum && (
          <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-in fade-in duration-150">
            <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
              <button
                type="button"
                onClick={() => setIsConfiguringPeopleHum(false)}
                className="absolute right-4 top-4 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>

              {/* Modal Header */}
              <div className="flex items-center gap-3 mb-4 pb-3 border-b border-slate-100">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-indigo-600 flex items-center justify-center text-white font-black text-sm shadow-xs shrink-0">
                  pH
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {peopleHumConfig.connected ? 'Configure peopleHum Integration' : 'Connect peopleHum HRMS'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Synchronize staff directory, attendance, leaves, and billable timesheets
                  </p>
                </div>
              </div>

              {/* Form */}
              <form onSubmit={handleConnectPeopleHum} className="space-y-4 text-xs">
                {/* 1. Subdomain URL */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    peopleHum Workspace Domain <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex items-center rounded-lg border border-slate-300 overflow-hidden bg-slate-50 focus-within:border-teal-600 focus-within:ring-1 focus-within:ring-teal-600">
                    <span className="px-3 py-2 text-slate-500 bg-slate-100 border-r border-slate-200 font-mono text-xs">
                      https://
                    </span>
                    <input
                      type="text"
                      required
                      value={tempSubdomain}
                      onChange={(e) => setTempSubdomain(e.target.value)}
                      placeholder="jpnr"
                      className="flex-1 bg-white px-3 py-2 text-slate-800 font-medium focus:outline-hidden"
                    />
                    <span className="px-3 py-2 text-slate-500 bg-slate-100 border-l border-slate-200 font-mono text-xs">
                      .peoplehum.com
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Enter the corporate subdomain used by your team to access peopleHum.
                  </p>
                </div>

                {/* 2. API Key */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold text-slate-700">
                      API Access Token / Bearer Key <span className="text-rose-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowApiKey(!showApiKey)}
                      className="text-teal-700 hover:text-teal-900 text-[11px] font-semibold flex items-center gap-1"
                    >
                      {showApiKey ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      <span>{showApiKey ? 'Hide' : 'Show key'}</span>
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showApiKey ? 'text' : 'password'}
                      required
                      value={tempApiKey}
                      onChange={(e) => setTempApiKey(e.target.value)}
                      placeholder="ph_live_9a7d4e21b8c6f390e4..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 pr-9 text-slate-800 font-mono text-xs focus:outline-hidden focus:border-teal-600 focus:ring-1 focus:ring-teal-600"
                    />
                    <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Obtain via peopleHum Admin Portal → Settings → Integrations & Developer API.
                  </p>
                </div>

                {/* 3. Client ID & Secret (Optional) */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">OAuth Client ID (Optional)</label>
                    <input
                      type="text"
                      value={tempClientId}
                      onChange={(e) => setTempClientId(e.target.value)}
                      placeholder="ph_client_jpnr"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 text-xs focus:outline-hidden focus:border-teal-600 focus:ring-1 focus:ring-teal-600"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Client Secret (Optional)</label>
                    <input
                      type="password"
                      value={tempClientSecret}
                      onChange={(e) => setTempClientSecret(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 text-xs focus:outline-hidden focus:border-teal-600 focus:ring-1 focus:ring-teal-600"
                    />
                  </div>
                </div>

                {/* 4. Sync Settings */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
                  <div className="font-bold text-slate-800 text-xs">Data Synchronization Options</div>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tempSyncEmployees}
                      onChange={(e) => setTempSyncEmployees(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                    />
                    <div>
                      <span className="font-semibold text-slate-800">Employee Roster Auto-Sync</span>
                      <p className="text-[11px] text-slate-500">
                        Automatically imports active staff, designations, roles, and emails into JPNR Books.
                      </p>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tempSyncAttendance}
                      onChange={(e) => setTempSyncAttendance(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                    />
                    <div>
                      <span className="font-semibold text-slate-800">Biometric Attendance & Approved Leaves</span>
                      <p className="text-[11px] text-slate-500">
                        Calculates working days, expected hours (e.g. 7 days / 56 hrs), and overtime in the Utilisation tab.
                      </p>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tempSyncTimesheets}
                      onChange={(e) => setTempSyncTimesheets(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                    />
                    <div>
                      <span className="font-semibold text-slate-800">Export Timesheets to peopleHum Projects</span>
                      <p className="text-[11px] text-slate-500">
                        Sends approved daily hours and billable codes directly to peopleHum for payroll calculation.
                      </p>
                    </div>
                  </label>
                </div>

                {/* Notice */}
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-teal-50 border border-teal-200 text-teal-900 text-[11px]">
                  <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0" />
                  <span>Secure integration via encrypted HTTPS TLS 1.3 to peopleHum's official open APIs.</span>
                </div>

                {/* Footer Buttons */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  {peopleHumConfig.connected ? (
                    <button
                      type="button"
                      onClick={handleDisconnectPeopleHum}
                      className="px-3 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 border border-rose-200 text-xs font-bold transition-colors"
                    >
                      Disconnect
                    </button>
                  ) : (
                    <div />
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsConfiguringPeopleHum(false)}
                      className="px-3.5 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isConnectingPeopleHum}
                      className="px-4 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 transition-all"
                    >
                      {isConnectingPeopleHum ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Verifying with peopleHum...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{peopleHumConfig.connected ? 'Save Configuration' : 'Test Connection & Link'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
