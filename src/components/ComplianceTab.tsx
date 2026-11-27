import React, { useState } from 'react';
import { 
  FileCheck2, 
  AlertTriangle, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  Filter, 
  Plus, 
  Search,
  Building,
  User,
  ShieldCheck,
  Tag
} from 'lucide-react';
import { Client, UserProfile } from '../types';

interface ComplianceTabProps {
  clients: Client[];
  users: UserProfile[];
}

interface StatutoryItem {
  id: string;
  act: 'Income Tax' | 'GST' | 'MCA Companies Act' | 'TDS / TCS' | 'Labour / PF';
  title: string;
  dueDate: string;
  clientName: string;
  period: string;
  status: 'pending' | 'in_progress' | 'completed' | 'urgent';
  assignedManager: string;
  statutoryForm: string;
}

const INITIAL_COMPLIANCE_ITEMS: StatutoryItem[] = [
  {
    id: 'comp_1',
    act: 'Income Tax',
    title: 'Tax Audit Report u/s 44AB & 3CD',
    dueDate: '2025-09-30',
    clientName: 'Reliance Industries Limited',
    period: 'FY 2024-25 (AY 2025-26)',
    status: 'in_progress',
    assignedManager: 'CA Rajesh Gupta',
    statutoryForm: 'Form 3CA-3CD',
  },
  {
    id: 'comp_2',
    act: 'GST',
    title: 'GSTR-3B Monthly Return & Tax Payment',
    dueDate: '2025-10-20',
    clientName: 'Tata Consultancy Services Ltd',
    period: 'September 2025',
    status: 'pending',
    assignedManager: 'CA Ananya Roy',
    statutoryForm: 'GSTR-3B',
  },
  {
    id: 'comp_3',
    act: 'TDS / TCS',
    title: 'Quarterly TDS Return (Q2)',
    dueDate: '2025-10-31',
    clientName: 'Adani Ports & SEZ Ltd',
    period: 'Q2 (Jul - Sep 2025)',
    status: 'urgent',
    assignedManager: 'CA Rajesh Gupta',
    statutoryForm: 'Form 26Q & 27Q',
  },
  {
    id: 'comp_4',
    act: 'MCA Companies Act',
    title: 'Filing Financial Statements AOC-4 (XBRL)',
    dueDate: '2025-10-30',
    clientName: 'Infosys Limited',
    period: 'FY 2024-25',
    status: 'pending',
    assignedManager: 'CA Rajesh Gupta',
    statutoryForm: 'Form AOC-4 XBRL',
  },
  {
    id: 'comp_5',
    act: 'GST',
    title: 'GSTR-1 Outward Supplies Statement',
    dueDate: '2025-10-11',
    clientName: 'Mahindra & Mahindra Ltd',
    period: 'September 2025',
    status: 'in_progress',
    assignedManager: 'CA Ananya Roy',
    statutoryForm: 'GSTR-1',
  },
  {
    id: 'comp_6',
    act: 'Income Tax',
    title: 'Corporate ITR Filing (Non-Audit)',
    dueDate: '2025-10-31',
    clientName: 'HDFC Life Insurance Co Ltd',
    period: 'AY 2025-26',
    status: 'completed',
    assignedManager: 'CA Rajesh Gupta',
    statutoryForm: 'ITR-6',
  },
];

export const ComplianceTab: React.FC<ComplianceTabProps> = ({ clients, users }) => {
  const [items, setItems] = useState<StatutoryItem[]>(INITIAL_COMPLIANCE_ITEMS);
  const [selectedAct, setSelectedAct] = useState<string>('all');
  const [searchFilter, setSearchFilter] = useState('');

  const filteredItems = items.filter((item) => {
    const matchesAct = selectedAct === 'all' || item.act === selectedAct;
    const matchesSearch =
      item.title.toLowerCase().includes(searchFilter.toLowerCase()) ||
      item.clientName.toLowerCase().includes(searchFilter.toLowerCase()) ||
      item.statutoryForm.toLowerCase().includes(searchFilter.toLowerCase());
    return matchesAct && matchesSearch;
  });

  const getStatusBadge = (status: StatutoryItem['status']) => {
    switch (status) {
      case 'completed':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800">Completed</span>;
      case 'in_progress':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-blue-100 text-blue-800">In Progress</span>;
      case 'urgent':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-red-100 text-red-800 animate-pulse">Urgent Due</span>;
      case 'pending':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-800">Upcoming</span>;
    }
  };

  const handleMarkComplete = (id: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: 'completed' } : item))
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-1">
            <span>portal.jpnr.co.in</span>
            <span>/</span>
            <span className="text-slate-700 font-semibold">account</span>
            <span>/</span>
            <span className="text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded">compliance</span>
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            Statutory Compliance & Regulatory Deadlines
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Real-time compliance calendar for Indian Chartered Accountant practices.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">
            Total Filings: {items.length} ({items.filter((i) => i.status === 'completed').length} Filed)
          </span>
        </div>
      </div>

      {/* FILTERS */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 text-xs">
          {['all', 'Income Tax', 'GST', 'MCA Companies Act', 'TDS / TCS'].map((act) => (
            <button
              key={act}
              onClick={() => setSelectedAct(act)}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all shrink-0 ${
                selectedAct === act
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {act === 'all' ? 'All Statutory Acts' : act}
            </button>
          ))}
        </div>

        <div className="w-full sm:w-64">
          <input
            type="text"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Search form, client, or act..."
            className="w-full text-xs rounded-lg border border-slate-300 px-3 py-1.5 text-slate-800 focus:border-indigo-500"
          />
        </div>
      </div>

      {/* TABLE */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Statutory Act & Form</th>
                <th className="py-3 px-4">Filing Details</th>
                <th className="py-3 px-4">Client Entity</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4">Assigned Manager</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3.5 px-4">
                    <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                      {item.act}
                    </span>
                    <div className="font-mono font-bold text-indigo-700 text-xs mt-1">
                      {item.statutoryForm}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-900">{item.title}</div>
                    <div className="text-[11px] text-slate-400">{item.period}</div>
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-800">
                    {item.clientName}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-mono font-bold text-slate-900">{item.dueDate}</div>
                    <div className="text-[10px] text-slate-400">Statutory Cutoff</div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 font-medium">
                    {item.assignedManager}
                  </td>
                  <td className="py-3.5 px-4">
                    {getStatusBadge(item.status)}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {item.status !== 'completed' ? (
                      <button
                        onClick={() => handleMarkComplete(item.id)}
                        className="px-2.5 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold transition-colors border border-emerald-200"
                      >
                        Mark Filed
                      </button>
                    ) : (
                      <span className="text-emerald-600 font-bold text-xs inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Filed
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
