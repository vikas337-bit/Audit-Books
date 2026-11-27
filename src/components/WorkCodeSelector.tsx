import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Search, ChevronDown, Check, Briefcase, X, Building2 } from 'lucide-react';
import { WorkCode, Client } from '../types';

interface WorkCodeSelectorProps {
  value: string;
  onChange: (workCodeId: string) => void;
  workCodes: WorkCode[];
  clients?: Client[];
  filterClientId?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  id?: string;
}

export const WorkCodeSelector: React.FC<WorkCodeSelectorProps> = ({
  value,
  onChange,
  workCodes,
  clients,
  filterClientId,
  placeholder = 'Select work code (search from 400+ engagements)...',
  required = false,
  disabled = false,
  className = '',
  id = 'work-code-selector'
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus search input on open
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  // Selected work code details
  const selectedCode = useMemo(() => {
    return workCodes.find(w => w.id === value);
  }, [workCodes, value]);

  // Filtered list based on search and optional client
  const filteredCodes = useMemo(() => {
    let list = workCodes;
    if (filterClientId) {
      list = list.filter(w => w.clientId === filterClientId);
    }
    if (!search.trim()) return list;

    const q = search.toLowerCase().trim();
    return list.filter(w => 
      w.code.toLowerCase().includes(q) ||
      w.title.toLowerCase().includes(q) ||
      w.clientName.toLowerCase().includes(q) ||
      (w.department && w.department.toLowerCase().includes(q))
    );
  }, [workCodes, filterClientId, search]);

  return (
    <div id={id} ref={containerRef} className={`relative ${className}`}>
      {/* Selector Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between text-left text-xs rounded-lg border px-3 py-2 transition-all ${
          disabled 
            ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
            : isOpen
            ? 'bg-white border-indigo-500 ring-2 ring-indigo-100 text-slate-900 shadow-xs'
            : 'bg-slate-50/70 border-slate-300 text-slate-800 hover:bg-white hover:border-slate-400'
        }`}
      >
        <div className="flex items-center gap-2 truncate pr-2">
          <Briefcase className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
          {selectedCode ? (
            <div className="truncate">
              <span className="font-mono font-bold text-slate-900 mr-1.5">{selectedCode.code}</span>
              <span className="text-slate-500 mr-1.5">• {selectedCode.clientName}</span>
              <span className="text-slate-700 truncate font-medium">({selectedCode.title})</span>
            </div>
          ) : (
            <span className="text-slate-400 font-normal">{placeholder}</span>
          )}
        </div>
        <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${isOpen ? 'rotate-180 text-indigo-600' : ''}`} />
      </button>

      {/* Popover Dropdown with Fast Virtual Search */}
      {isOpen && (
        <div className="absolute z-50 mt-1 w-full min-w-[340px] max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl animate-in fade-in zoom-in-95 duration-100 overflow-hidden">
          {/* Search Header */}
          <div className="p-2.5 border-b border-slate-100 bg-slate-50/70">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                ref={inputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Type code, client name, or scope (400+ codes)..."
                className="w-full text-xs rounded-lg border border-slate-300 bg-white pl-8 pr-7 py-1.5 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <div className="flex items-center justify-between mt-1.5 px-1 text-[11px] text-slate-500">
              <span>Found <strong>{filteredCodes.length}</strong> matching work codes</span>
              {filterClientId && (
                <span className="text-indigo-600 font-medium">Filtered by client entity</span>
              )}
            </div>
          </div>

          {/* List of Work Codes */}
          <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 p-1">
            {filteredCodes.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                No work codes match "{search}".
              </div>
            ) : (
              filteredCodes.slice(0, 150).map((wc) => {
                const isSelected = wc.id === value;
                return (
                  <button
                    key={wc.id}
                    type="button"
                    onClick={() => {
                      onChange(wc.id);
                      setIsOpen(false);
                      setSearch('');
                    }}
                    className={`w-full text-left p-2.5 rounded-lg transition-colors flex items-start justify-between gap-3 text-xs ${
                      isSelected
                        ? 'bg-indigo-50/80 text-indigo-950 font-medium'
                        : 'hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900 bg-slate-100 border border-slate-200 px-1.5 py-0.2 rounded text-[11px]">
                          {wc.code}
                        </span>
                        <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold uppercase ${
                          wc.status === 'billed' ? 'bg-emerald-100 text-emerald-800' :
                          wc.status === 'ongoing' ? 'bg-blue-100 text-blue-800' : 'bg-slate-200 text-slate-700'
                        }`}>
                          {wc.status}
                        </span>
                        <span className="text-[10px] text-slate-400 truncate">
                          {wc.department}
                        </span>
                      </div>
                      <div className="font-semibold text-slate-900 truncate">
                        {wc.clientName}
                      </div>
                      <div className="text-[11px] text-slate-600 truncate">
                        {wc.title}
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      {isSelected ? (
                        <div className="h-5 w-5 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                          <Check className="w-3 h-3" />
                        </div>
                      ) : (
                        <div className="text-[10px] font-mono text-slate-400">
                          {wc.budgetedHours}h bgt
                        </div>
                      )}
                    </div>
                  </button>
                );
              })
            )}
            {filteredCodes.length > 150 && (
              <div className="p-2 text-center text-[11px] font-medium text-slate-500 bg-slate-50 rounded">
                Showing top 150 of {filteredCodes.length} work codes. Refine search query for specific engagement.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
