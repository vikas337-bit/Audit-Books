import React, { useState } from 'react';
import { 
  CheckSquare, 
  Plus, 
  Search, 
  Filter, 
  Calendar, 
  Clock, 
  AlertCircle, 
  CheckCircle2, 
  ArrowUpRight, 
  Briefcase, 
  User, 
  Tag, 
  ListFilter,
  Layers,
  ChevronRight,
  Sparkles
} from 'lucide-react';
import { TaskItem, TaskPriority, TaskStatus, TaskCategory, UserProfile, WorkCode, Client } from '../types';
import { storageService } from '../services/storageService';

interface TaskTabProps {
  currentUser: UserProfile;
  tasks: TaskItem[];
  workCodes: WorkCode[];
  clients: Client[];
  users: UserProfile[];
  onNavigateTab: (tab: string) => void;
}

export const TaskTab: React.FC<TaskTabProps> = ({
  currentUser,
  tasks,
  workCodes,
  clients,
  users,
  onNavigateTab,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all'); // 'all' | 'my' | specific userId
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // New Task Form State
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDescription, setNewTaskDescription] = useState('');
  const [newTaskWorkCodeId, setNewTaskWorkCodeId] = useState(workCodes[0]?.id || '');
  const [newTaskCategory, setNewTaskCategory] = useState<TaskCategory>('Statutory Audit');
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>('high');
  const [newTaskAssigneeId, setNewTaskAssigneeId] = useState(currentUser.id);
  const [newTaskDueDate, setNewTaskDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  });
  const [newTaskEstimatedHours, setNewTaskEstimatedHours] = useState(10);

  // Filter tasks
  const filteredTasks = tasks.filter(t => {
    const matchesSearch = 
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.workCodeCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.assigneeName.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    const matchesPriority = priorityFilter === 'all' || t.priority === priorityFilter;
    const matchesCategory = categoryFilter === 'all' || t.category === categoryFilter;
    
    let matchesAssignee = true;
    if (assigneeFilter === 'my') {
      matchesAssignee = t.assigneeId === currentUser.id;
    } else if (assigneeFilter !== 'all') {
      matchesAssignee = t.assigneeId === assigneeFilter;
    }

    return matchesSearch && matchesStatus && matchesPriority && matchesCategory && matchesAssignee;
  });

  // KPI Metrics
  const totalCount = tasks.length;
  const inProgressCount = tasks.filter(t => t.status === 'in-progress').length;
  const reviewCount = tasks.filter(t => t.status === 'review').length;
  const completedCount = tasks.filter(t => t.status === 'completed').length;
  const todoCount = tasks.filter(t => t.status === 'todo').length;

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle || !newTaskWorkCodeId) return;

    const selectedCode = workCodes.find(w => w.id === newTaskWorkCodeId);
    const assignedUser = users.find(u => u.id === newTaskAssigneeId);

    const createdTask: TaskItem = {
      id: `task_${Date.now()}`,
      title: newTaskTitle,
      description: newTaskDescription,
      workCodeId: newTaskWorkCodeId,
      workCodeCode: selectedCode?.code || 'JPNR/2025/GEN-001',
      clientId: selectedCode?.clientId || '',
      clientName: selectedCode?.clientName || 'Client Entity',
      category: newTaskCategory,
      priority: newTaskPriority,
      status: 'todo',
      assigneeId: newTaskAssigneeId,
      assigneeName: assignedUser?.name || currentUser.name,
      dueDate: newTaskDueDate,
      estimatedHours: Number(newTaskEstimatedHours) || 8,
      actualHours: 0,
      createdAt: new Date().toISOString().split('T')[0],
    };

    storageService.addTask(createdTask);
    setIsCreateModalOpen(false);
    setNewTaskTitle('');
    setNewTaskDescription('');
  };

  const handleStatusChange = (taskId: string, newStatus: TaskStatus) => {
    storageService.updateTaskStatus(taskId, newStatus);
  };

  const getPriorityBadge = (priority: TaskPriority) => {
    switch (priority) {
      case 'urgent':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'high':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'medium':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'low':
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getStatusBadge = (status: TaskStatus) => {
    switch (status) {
      case 'todo':
        return { label: 'To Do', color: 'bg-slate-100 text-slate-700' };
      case 'in-progress':
        return { label: 'In Progress', color: 'bg-blue-100 text-blue-800' };
      case 'review':
        return { label: 'Under Review', color: 'bg-purple-100 text-purple-800' };
      case 'completed':
        return { label: 'Completed', color: 'bg-emerald-100 text-emerald-800' };
    }
  };

  const statusColumns: { id: TaskStatus; label: string; count: number; color: string }[] = [
    { id: 'todo', label: 'To Do', count: todoCount, color: 'border-slate-300' },
    { id: 'in-progress', label: 'In Progress', count: inProgressCount, color: 'border-blue-400' },
    { id: 'review', label: 'Partner / QA Review', count: reviewCount, color: 'border-purple-400' },
    { id: 'completed', label: 'Completed', count: completedCount, color: 'border-emerald-400' },
  ];

  return (
    <div className="space-y-6">
      {/* HEADER BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-1">
            <span>portal.jpnr.co.in</span>
            <span>/</span>
            <span className="text-slate-700 font-semibold">account</span>
            <span>/</span>
            <span className="text-indigo-600 font-semibold">tasks</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 flex items-center gap-2.5">
            <CheckSquare className="h-6 w-6 text-indigo-700" />
            Task Management & Engagement Deliverables
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track audit checklists, tax schedules, CARO procedures, and partner review workpapers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* View Toggle */}
          <div className="bg-slate-100 p-0.5 rounded-lg flex items-center border border-slate-200 text-xs">
            <button
              onClick={() => setViewMode('board')}
              className={`px-3 py-1.5 rounded-md font-semibold transition-colors ${
                viewMode === 'board' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Kanban Board
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded-md font-semibold transition-colors ${
                viewMode === 'list' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              List View
            </button>
          </div>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition-colors shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Create Task</span>
          </button>
        </div>
      </div>

      {/* KPI METRIC CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs">
          <div className="text-slate-500 text-[11px] font-bold uppercase tracking-wider">All Deliverables</div>
          <div className="text-2xl font-black text-slate-900 mt-1">{totalCount}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{todoCount} pending start</div>
        </div>
        <div className="bg-white rounded-xl border border-blue-200 bg-blue-50/20 p-3.5 shadow-2xs">
          <div className="text-blue-700 text-[11px] font-bold uppercase tracking-wider">In Progress</div>
          <div className="text-2xl font-black text-blue-900 mt-1">{inProgressCount}</div>
          <div className="text-[11px] text-blue-700/80 mt-0.5">Actively tracked in timesheets</div>
        </div>
        <div className="bg-white rounded-xl border border-purple-200 bg-purple-50/20 p-3.5 shadow-2xs">
          <div className="text-purple-700 text-[11px] font-bold uppercase tracking-wider">Under QA / Partner Review</div>
          <div className="text-2xl font-black text-purple-900 mt-1">{reviewCount}</div>
          <div className="text-[11px] text-purple-700/80 mt-0.5">Awaiting partner sign-off</div>
        </div>
        <div className="bg-white rounded-xl border border-emerald-200 bg-emerald-50/20 p-3.5 shadow-2xs">
          <div className="text-emerald-700 text-[11px] font-bold uppercase tracking-wider">Completed</div>
          <div className="text-2xl font-black text-emerald-800 mt-1">{completedCount}</div>
          <div className="text-[11px] text-emerald-700/80 mt-0.5">Ready for client delivery</div>
        </div>
      </div>

      {/* FILTER & SEARCH ROW */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search tasks, codes, or clients..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Priority filter */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="py-1.5 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          {/* Assignee filter */}
          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="py-1.5 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All Assignees</option>
            <option value="my">Assigned to Me ({currentUser.name})</option>
            {users.map(u => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>

          {/* Category filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="py-1.5 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All Practice Areas</option>
            <option value="Statutory Audit">Statutory Audit</option>
            <option value="Direct Tax & TP">Direct Tax & TP</option>
            <option value="GST & Indirect Tax">GST & Indirect Tax</option>
            <option value="ROC & Company Law">ROC & Company Law</option>
            <option value="Internal Controls & Risk">Internal Controls & Risk</option>
          </select>
        </div>
      </div>

      {/* VIEW MODE 1: KANBAN BOARD */}
      {viewMode === 'board' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {statusColumns.map((col) => {
            const colTasks = filteredTasks.filter(t => t.status === col.id);
            return (
              <div key={col.id} className="bg-slate-100/70 rounded-xl p-3.5 border border-slate-200/80 min-h-[500px] flex flex-col">
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200">
                  <div className="flex items-center gap-2">
                    <div className={`w-2.5 h-2.5 rounded-full ${
                      col.id === 'todo' ? 'bg-slate-400' :
                      col.id === 'in-progress' ? 'bg-blue-500' :
                      col.id === 'review' ? 'bg-purple-500' : 'bg-emerald-500'
                    }`} />
                    <span className="font-bold text-xs text-slate-800 uppercase tracking-wider">{col.label}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white text-slate-700 border border-slate-200 shadow-2xs">
                    {colTasks.length}
                  </span>
                </div>

                <div className="space-y-3 flex-1 overflow-y-auto">
                  {colTasks.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
                      No tasks in this column
                    </div>
                  ) : (
                    colTasks.map((task) => (
                      <div
                        key={task.id}
                        className="bg-white rounded-xl p-4 border border-slate-200 shadow-2xs hover:shadow-xs transition-shadow space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${getPriorityBadge(task.priority)}`}>
                            {task.priority}
                          </span>
                          <span className="text-[10px] font-mono text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                            {task.workCodeCode}
                          </span>
                        </div>

                        <div>
                          <h4 className="text-xs font-bold text-slate-900 leading-snug">
                            {task.title}
                          </h4>
                          {task.description && (
                            <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                              {task.description}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                          <span className="flex items-center gap-1 font-medium text-slate-700">
                            <User className="w-3.5 h-3.5 text-slate-400" />
                            {task.assigneeName}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            {task.estimatedHours}h
                          </span>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[10px] text-slate-500 flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-slate-400" />
                            Due: {task.dueDate}
                          </span>

                          <div className="flex items-center gap-1">
                            {/* Fast status switch button */}
                            {task.status !== 'completed' && (
                              <button
                                onClick={() => {
                                  const nextStatus: TaskStatus = 
                                    task.status === 'todo' ? 'in-progress' :
                                    task.status === 'in-progress' ? 'review' : 'completed';
                                  handleStatusChange(task.id, nextStatus);
                                }}
                                className="px-2 py-1 rounded bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 text-[10px] font-bold transition-colors flex items-center gap-0.5"
                                title="Move to next stage"
                              >
                                <span>Advance</span>
                                <ChevronRight className="w-3 h-3" />
                              </button>
                            )}
                            <button
                              onClick={() => onNavigateTab('time')}
                              className="px-2 py-1 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-bold transition-colors"
                              title="Log hours in timesheet"
                            >
                              Log Time
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* VIEW MODE 2: STRUCTURED LIST */
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="p-3.5">Task Description</th>
                  <th className="p-3.5">Work Code & Client</th>
                  <th className="p-3.5">Practice Area</th>
                  <th className="p-3.5">Assignee</th>
                  <th className="p-3.5">Priority</th>
                  <th className="p-3.5">Due Date</th>
                  <th className="p-3.5">Est. Hours</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredTasks.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-slate-400">
                      No matching tasks found.
                    </td>
                  </tr>
                ) : (
                  filteredTasks.map((t) => {
                    const statusInfo = getStatusBadge(t.status);
                    return (
                      <tr key={t.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="p-3.5 max-w-xs">
                          <div className="font-bold text-slate-900 leading-snug">{t.title}</div>
                          {t.description && (
                            <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{t.description}</div>
                          )}
                        </td>
                        <td className="p-3.5">
                          <div className="font-mono text-indigo-700 font-bold text-[11px]">{t.workCodeCode}</div>
                          <div className="text-slate-600 text-[11px]">{t.clientName}</div>
                        </td>
                        <td className="p-3.5 text-slate-700">{t.category}</td>
                        <td className="p-3.5 font-medium text-slate-900">{t.assigneeName}</td>
                        <td className="p-3.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${getPriorityBadge(t.priority)}`}>
                            {t.priority}
                          </span>
                        </td>
                        <td className="p-3.5 text-slate-600 font-mono text-[11px]">{t.dueDate}</td>
                        <td className="p-3.5 font-bold text-slate-800">{t.estimatedHours} hrs</td>
                        <td className="p-3.5">
                          <select
                            value={t.status}
                            onChange={(e) => handleStatusChange(t.id, e.target.value as TaskStatus)}
                            className={`py-1 px-2 rounded-md font-bold text-[11px] border focus:outline-none ${statusInfo.color}`}
                          >
                            <option value="todo">To Do</option>
                            <option value="in-progress">In Progress</option>
                            <option value="review">Under Review</option>
                            <option value="completed">Completed</option>
                          </select>
                        </td>
                        <td className="p-3.5 text-right">
                          <button
                            onClick={() => onNavigateTab('time')}
                            className="px-2.5 py-1 rounded bg-indigo-50 text-indigo-700 font-bold hover:bg-indigo-100 text-[11px]"
                          >
                            Log Time
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CREATE NEW TASK MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-indigo-600" />
                Create New Engagement Task
              </h3>
              <button 
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Task Title & Deliverable <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Test of Controls for Procurement Cycle"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Engagement Work Code <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={newTaskWorkCodeId}
                  onChange={(e) => setNewTaskWorkCodeId(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300 focus:border-indigo-500 focus:outline-none font-mono"
                >
                  {workCodes.map((wc) => (
                    <option key={wc.id} value={wc.id}>
                      {wc.code} - {wc.title} ({wc.clientName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Practice Area</label>
                  <select
                    value={newTaskCategory}
                    onChange={(e) => setNewTaskCategory(e.target.value as TaskCategory)}
                    className="w-full p-2 rounded-lg border border-slate-300 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="Statutory Audit">Statutory Audit</option>
                    <option value="Direct Tax & TP">Direct Tax & TP</option>
                    <option value="GST & Indirect Tax">GST & Indirect Tax</option>
                    <option value="ROC & Company Law">ROC & Company Law</option>
                    <option value="Internal Controls & Risk">Internal Controls & Risk</option>
                    <option value="Accounting & MIS">Accounting & MIS</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Priority</label>
                  <select
                    value={newTaskPriority}
                    onChange={(e) => setNewTaskPriority(e.target.value as TaskPriority)}
                    className="w-full p-2 rounded-lg border border-slate-300 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="urgent">Urgent (Immediate Partner Attention)</option>
                    <option value="high">High Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="low">Low Priority</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1">
                  <label className="font-bold text-slate-700 block mb-1">Assignee</label>
                  <select
                    value={newTaskAssigneeId}
                    onChange={(e) => setNewTaskAssigneeId(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 focus:border-indigo-500 focus:outline-none"
                  >
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                </div>
                <div className="col-span-1">
                  <label className="font-bold text-slate-700 block mb-1">Due Date</label>
                  <input
                    type="date"
                    required
                    value={newTaskDueDate}
                    onChange={(e) => setNewTaskDueDate(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div className="col-span-1">
                  <label className="font-bold text-slate-700 block mb-1">Est. Hours</label>
                  <input
                    type="number"
                    min="1"
                    value={newTaskEstimatedHours}
                    onChange={(e) => setNewTaskEstimatedHours(Number(e.target.value))}
                    className="w-full p-2 rounded-lg border border-slate-300 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Procedure Details / Workpaper Notes</label>
                <textarea
                  rows={3}
                  placeholder="Detail testing procedures, sample sizes, accounting standards (IND AS/CARO), or reference files..."
                  value={newTaskDescription}
                  onChange={(e) => setNewTaskDescription(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white font-bold hover:bg-indigo-700"
                >
                  Save Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
