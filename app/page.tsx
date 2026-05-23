"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Check,
  Plus,
  Trash2,
  Edit2,
  Search,
  CheckSquare,
  Briefcase,
  User,
  ShoppingBag,
  Heart,
  Tag,
  X,
  ArrowUpDown,
  Clock,
  Filter
} from "lucide-react";
import { cn } from "@/lib/utils";

// Types
type Priority = "low" | "medium" | "high";

interface Todo {
  id: string;
  title: string;
  completed: boolean;
  priority: Priority;
  category: string;
  createdAt: number;
}

interface CategoryConfig {
  name: string;
  icon: React.ComponentType<{ className?: string }>;
}

// Predefined Categories with icons
const CATEGORIES: Record<string, CategoryConfig> = {
  Personal: {
    name: "Personal",
    icon: User
  },
  Work: {
    name: "Work",
    icon: Briefcase
  },
  Shopping: {
    name: "Shopping",
    icon: ShoppingBag
  },
  Health: {
    name: "Health",
    icon: Heart
  },
  Other: {
    name: "Other",
    icon: Tag
  }
};

// Initial state placeholders for a clean cold start experience
const INITIAL_TODOS: Todo[] = [
  {
    id: "1",
    title: "Refine design system typography scales",
    completed: false,
    priority: "high",
    category: "Work",
    createdAt: Date.now() - 3600000 * 4
  },
  {
    id: "2",
    title: "Review quarterly performance benchmarks",
    completed: false,
    priority: "medium",
    category: "Work",
    createdAt: Date.now() - 3600000 * 2
  },
  {
    id: "3",
    title: "Schedule maintenance for studio equipment",
    completed: true,
    priority: "low",
    category: "Personal",
    createdAt: Date.now() - 3600000 * 24
  },
  {
    id: "4",
    title: "Draft thoughts on new home renovation draft",
    completed: false,
    priority: "low",
    category: "Personal",
    createdAt: Date.now() - 3600000 * 12
  }
];

export default function Page() {
  // Application states
  const [todos, setTodos] = useState<Todo[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);

  // Todo input fields
  const [newTitle, setNewTitle] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Personal");
  const [selectedPriority, setSelectedPriority] = useState<Priority>("medium");

  // Filters & Search State
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<"all" | "active" | "completed">("all");
  const [sortBy, setSortBy] = useState<"date" | "priority" | "alphabetical">("date");
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string>("all");

  // Editing state
  const [editingTodoId, setEditingTodoId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const editInputRef = useRef<HTMLInputElement>(null);

  // Computed Date Header
  const [formattedDate, setFormattedDate] = useState("Tuesday, October 24");

  // Synchronize with LocalStorage and setup Header safely on Mount
  useEffect(() => {
    const timer = setTimeout(() => {
      // 1. Setup dynamic formatted date header
      try {
        const today = new Date();
        const options: Intl.DateTimeFormatOptions = {
          weekday: "long",
          month: "long",
          day: "numeric"
        };
        setFormattedDate(today.toLocaleDateString("en-US", options));
      } catch (e) {
        // Fallback remains Tuesday, October 24
      }

      // 2. Synchronize preset state
      const stored = localStorage.getItem("workspace_todos_list");
      if (stored) {
        try {
          setTodos(JSON.parse(stored));
        } catch (e) {
          console.error("Failed to parse stored items, loading presets", e);
          setTodos(INITIAL_TODOS);
        }
      } else {
        setTodos(INITIAL_TODOS);
      }
      setIsInitialized(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Sync state mutations back to storage
  useEffect(() => {
    if (isInitialized) {
      localStorage.setItem("workspace_todos_list", JSON.stringify(todos));
    }
  }, [todos, isInitialized]);

  // Handle inline edit input autofocuses
  useEffect(() => {
    if (editingTodoId && editInputRef.current) {
      editInputRef.current.focus();
    }
  }, [editingTodoId]);

  // Computed metrics
  const totalCount = todos.length;
  const completedCount = useMemo(() => todos.filter(t => t.completed).length, [todos]);
  const progressPercent = useMemo(() => {
    if (totalCount === 0) return 0;
    return Math.round((completedCount / totalCount) * 100);
  }, [totalCount, completedCount]);

  // Priority color definitions from theme specification
  const priorityThemeColors = {
    high: "#E87E7E",   // Reddish pink
    medium: "#E8C57E", // Warm yellow
    low: "#7EBCE8"     // Clean blue
  };

  // Split view of active and completed to match minimalist list categorization
  const { activeTodos, completedTodos } = useMemo(() => {
    const active: Todo[] = [];
    const completed: Todo[] = [];

    // Filter list raw data
    let currentFiltered = [...todos];

    // 1. Text Search Filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      currentFiltered = currentFiltered.filter(todo => todo.title.toLowerCase().includes(q));
    }

    // 2. Category Filter
    if (activeCategoryFilter !== "all") {
      currentFiltered = currentFiltered.filter(todo => todo.category === activeCategoryFilter);
    }

    // 3. Sorting logic
    currentFiltered.sort((a, b) => {
      if (sortBy === "date") {
        return b.createdAt - a.createdAt; // Newer first
      }
      if (sortBy === "priority") {
        const priorityWeights: Record<Priority, number> = { high: 3, medium: 2, low: 1 };
        return priorityWeights[b.priority] - priorityWeights[a.priority]; // Highest priority first
      }
      if (sortBy === "alphabetical") {
        return a.title.localeCompare(b.title);
      }
      return 0;
    });

    currentFiltered.forEach(todo => {
      if (todo.completed) {
        completed.push(todo);
      } else {
        active.push(todo);
      }
    });

    return { activeTodos: active, completedTodos: completed };
  }, [todos, searchQuery, activeCategoryFilter, sortBy]);

  // Handlers
  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const newTodo: Todo = {
      id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 11),
      title: newTitle.trim(),
      completed: false,
      priority: selectedPriority,
      category: selectedCategory,
      createdAt: Date.now()
    };

    setTodos(prev => [newTodo, ...prev]);
    setNewTitle("");
  };

  const handleToggleComplete = (id: string) => {
    setTodos(prev =>
      prev.map(todo =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo
      )
    );
  };

  const handleDeleteTodo = (id: string) => {
    setTodos(prev => prev.filter(todo => todo.id !== id));
  };

  const handleStartEditing = (todo: Todo) => {
    setEditingTodoId(todo.id);
    setEditingText(todo.title);
  };

  const handleSaveEdit = (id: string) => {
    if (!editingText.trim()) {
      handleDeleteTodo(id);
      setEditingTodoId(null);
      return;
    }
    setTodos(prev =>
      prev.map(todo =>
        todo.id === id ? { ...todo, title: editingText.trim() } : todo
      )
    );
    setEditingTodoId(null);
  };

  const handleCancelEdit = () => {
    setEditingTodoId(null);
    setEditingText("");
  };

  const handleClearCompleted = () => {
    setTodos(prev => prev.filter(todo => !todo.completed));
  };

  const handleMarkAllAsCompleted = () => {
    setTodos(prev => prev.map(todo => ({ ...todo, completed: true })));
  };

  // List filter count helper helper function
  const getCategoryCount = (catName: string) => {
    return todos.filter(t => t.category === catName).length;
  };

  return (
    <main className="min-h-screen bg-[#F9F9F8] text-[#2D2D2D] font-sans flex flex-col justify-start items-center p-6 md:p-12 relative select-none">
      {/* Outer constraint matching 1024x768 scale limits dynamically but remaining responsive */}
      <div className="w-full max-w-4xl flex flex-col flex-1" id="todo-app-root">
        
        {/* Header Section (Matching theme variables perfectly) */}
        <div className="flex items-baseline justify-between mb-10 border-b border-[#E5E5E1] pb-6" id="todo-header">
          <div>
            <h1 className="text-4xl font-light tracking-tight text-[#2D2D2D]">Today</h1>
            <p className="text-xs text-[#8C8C8C] mt-1.5 uppercase tracking-[0.18em] font-medium font-mono">
              {formattedDate}
            </p>
          </div>
          <div className="text-right">
            <span className="text-3xl font-light text-[#2D2D2D]">{progressPercent}%</span>
            <p className="text-[10px] text-[#8C8C8C] mt-0.5 uppercase tracking-[0.2em] font-bold">
              Productivity
            </p>
          </div>
        </div>

        {/* Dynamic Multi-Column Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 flex-1 items-start">
          
          {/* Column 1: Sidebar Navigation for Filter Actions */}
          <div className="md:col-span-1 flex flex-col gap-8 md:sticky md:top-4">
            
            {/* Category Lists menu */}
            <div>
              <p className="text-[10px] text-[#8C8C8C] uppercase tracking-[0.2em] font-bold mb-4 font-mono">
                Lists
              </p>
              <ul className="space-y-3.5">
                <li 
                  onClick={() => setActiveCategoryFilter("all")}
                  className={cn(
                    "text-sm tracking-wide transition-all cursor-pointer font-medium flex items-center justify-between group",
                    activeCategoryFilter === "all"
                      ? "border-l-2 border-[#2D2D2D] pl-3 text-[#2D2D2D] font-semibold"
                      : "text-[#8C8C8C] pl-[14px] hover:text-[#2D2D2D]"
                  )}
                >
                  <span>All Lists</span>
                  <span className="text-[10px] bg-[#EDEDEA] text-[#8C8C8C] font-mono px-2 py-0.5 rounded-sm">
                    {todos.length}
                  </span>
                </li>

                {Object.values(CATEGORIES).map(cat => {
                  const isSelected = activeCategoryFilter === cat.name;
                  const count = getCategoryCount(cat.name);

                  return (
                    <li
                      key={cat.name}
                      onClick={() => setActiveCategoryFilter(cat.name)}
                      className={cn(
                        "text-sm tracking-wide transition-all cursor-pointer flex items-center justify-between group",
                        isSelected
                          ? "border-l-2 border-[#2D2D2D] pl-3 text-[#2D2D2D] font-semibold"
                          : "text-[#8C8C8C] pl-[14px] hover:text-[#2D2D2D]"
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <cat.icon className="w-3.5 h-3.5" />
                        {cat.name}
                      </span>
                      <span className="text-[10px] bg-[#EDEDEA] text-[#8C8C8C] font-mono px-2 py-0.5 rounded-sm">
                        {count}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Premium Legend priorities showing exact matches with theme specifications */}
            <div>
              <p className="text-[10px] text-[#8C8C8C] uppercase tracking-[0.2em] font-bold mb-4 font-mono">
                Priority Scale
              </p>
              <ul className="space-y-3">
                <li className="flex items-center gap-2.5 text-xs text-[#8C8C8C] font-mono tracking-wider">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: priorityThemeColors.high }} />
                  High Priority
                </li>
                <li className="flex items-center gap-2.5 text-xs text-[#8C8C8C] font-mono tracking-wider">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: priorityThemeColors.medium }} />
                  Medium Priority
                </li>
                <li className="flex items-center gap-2.5 text-xs text-[#8C8C8C] font-mono tracking-wider">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: priorityThemeColors.low }} />
                  Low Priority
                </li>
              </ul>
            </div>

            {/* Utility status box to guide user interactions cleanly */}
            <div className="bg-white/80 p-4 border border-[#EDEDEA] rounded-sm hidden md:block">
              <p className="text-[10px] text-[#8C8C8C] uppercase tracking-wider font-bold mb-1 font-mono">
                Local Status
              </p>
              <p className="text-xs text-[#8C8C8C] leading-snug">
                This device has stored <strong className="text-[#2D2D2D] font-semibold">{totalCount}</strong> active tasks safely.
              </p>
            </div>
          </div>

          {/* Column 2: Main Working Slate area */}
          <div className="md:col-span-3 flex flex-col gap-6">

            {/* Minimal Inline Creation Area (Matches bottom-line boundary design exactly) */}
            <form onSubmit={handleAddTodo} className="mb-4" id="todo-creator-form">
              <div className="relative mb-4">
                <input
                  type="text"
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  placeholder="Press enter to add active task..."
                  required
                  className="w-full bg-transparent border-0 border-b border-[#E5E5E1] text-xl font-light placeholder-[#B2B2AE] focus:ring-0 focus:outline-none pb-3 pt-1 text-[#2D2D2D] transition focus:border-[#2D2D2D]"
                  id="todo-input-title"
                />
              </div>

              {/* Inline category and selectors row */}
              <div className="flex flex-wrap items-center justify-between gap-4 py-1 text-xs text-[#8C8C8C]">
                {/* Active categories selector bubble */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#A3A3A0]">Active List:</span>
                  <div className="flex gap-1">
                    {Object.keys(CATEGORIES).map(catName => (
                      <button
                        key={catName}
                        type="button"
                        onClick={() => setSelectedCategory(catName)}
                        className={cn(
                          "px-2.5 py-1 text-[11px] border border-[#EDEDEA] rounded-sm transition-all cursor-pointer",
                          selectedCategory === catName
                            ? "bg-[#2D2D2D] border-[#2D2D2D] text-white font-medium shadow-xs"
                            : "bg-white text-[#8C8C8C] hover:text-[#2D2D2D] hover:bg-[#EDEDEA]/50"
                        )}
                      >
                        {catName}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Inline priority slider block */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#A3A3A0]">Priority:</span>
                  <div className="flex border border-[#E5E5E1] rounded-sm p-0.5 bg-white">
                    {(["low", "medium", "high"] as Priority[]).map(pri => (
                      <button
                        key={pri}
                        type="button"
                        onClick={() => setSelectedPriority(pri)}
                        className={cn(
                          "px-2.5 py-0.5 text-[10px] uppercase tracking-wider font-semibold rounded-xs transition cursor-pointer font-mono",
                          selectedPriority === pri
                            ? "bg-[#2D2D2D] text-white"
                            : "text-[#8C8C8C] hover:text-[#2D2D2D] hover:bg-slate-100"
                        )}
                      >
                        {pri}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </form>

            {/* Filtering, Searching option-bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3.5 border border-[#E5E5E1] rounded-sm text-xs">
              {/* Minimal Search Trigger */}
              <div className="relative flex-1 max-w-xs">
                <Search className="w-3.5 h-3.5 text-[#B2B2AE] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Filter key queries..."
                  className="w-full bg-transparent text-xs text-[#2D2D2D] placeholder-[#B2B2AE] pl-8 pr-6 py-1 select-text border-none focus:ring-0 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8C8C8C] hover:text-[#2D2D2D] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Auxiliary Quick controls */}
              <div className="flex items-center gap-3 self-end sm:self-auto font-mono text-[11px]">
                {/* Sorting options selector */}
                <div className="flex items-center gap-1 text-[#8C8C8C]">
                  <ArrowUpDown className="w-3 h-3" />
                  <span>Sort By:</span>
                  <select
                    value={sortBy}
                    onChange={e => setSortBy(e.target.value as any)}
                    className="bg-[#F9F9F8] border border-[#E5E5E1] text-[#2D2D2D] px-2 py-1 rounded-sm cursor-pointer focus:outline-none text-[11px] font-mono tracking-tight"
                  >
                    <option value="date">Newest</option>
                    <option value="priority">Priority</option>
                    <option value="alphabetical">A-Z</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Combined Active List Items Container */}
            <div className="flex flex-col space-y-2.5" id="todo-items-list">
              <AnimatePresence mode="popLayout" initial={false}>
                
                {/* Section header if category selection is active */}
                {activeCategoryFilter !== "all" && (
                  <div className="pb-1">
                    <span className="text-[10px] font-mono text-[#8C8C8C] border-b border-[#E5E5E1] pb-1 uppercase tracking-widest block w-max">
                      Selected Category: {activeCategoryFilter}
                    </span>
                  </div>
                )}

                {/* Active Items */}
                {activeTodos.map((todo, idx) => {
                  const isEditing = editingTodoId === todo.id;

                  return (
                    <motion.div
                      key={todo.id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      transition={{ duration: 0.15 }}
                      className="group flex items-center gap-4 p-4.5 bg-white border border-[#EDEDEA] rounded-sm transition hover:border-[#D1D1CD]/90 relative"
                    >
                      {/* Custom square checked tag */}
                      <button
                        type="button"
                        onClick={() => handleToggleComplete(todo.id)}
                        className="w-5 h-5 border border-[#D1D1CD] rounded-sm flex items-center justify-center cursor-pointer hover:border-[#2D2D2D] bg-white transition shrink-0"
                        title="Complete task"
                      >
                        {todo.completed && (
                          <div className="w-full h-full bg-[#2D2D2D] flex items-center justify-center">
                            <Check className="w-3 h-3 text-white stroke-[3]" />
                          </div>
                        )}
                      </button>

                      {/* Title block */}
                      <div className="flex-1 min-w-0 pr-2">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              ref={editInputRef}
                              type="text"
                              value={editingText}
                              onChange={e => setEditingText(e.target.value)}
                              onKeyDown={e => {
                                if (e.key === "Enter") handleSaveEdit(todo.id);
                                if (e.key === "Escape") handleCancelEdit();
                              }}
                              onBlur={() => handleSaveEdit(todo.id)}
                              className="w-full bg-[#F9F9F8] border border-[#D1D1CD] rounded-sm px-2.5 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-[#2D2D2D]"
                            />
                            <button
                              onClick={() => handleSaveEdit(todo.id)}
                              className="text-[#2D2D2D] font-medium text-xs hover:underline shrink-0 p-1 cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              onClick={handleCancelEdit}
                              className="text-[#8C8C8C] text-xs hover:underline shrink-0 p-1 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-col">
                            <span
                              onDoubleClick={() => handleStartEditing(todo)}
                              className="text-[14.5px] font-normal text-[#2D2D2D] truncate break-all selection:bg-[#E5E5E1] cursor-text leading-snug"
                            >
                              {todo.title}
                            </span>
                            {/* Metadata Subtitle with bullets */}
                            <p className="text-[11px] text-[#A3A3A0] mt-0.5 flex items-center gap-1.5 font-medium">
                              <span>{todo.category}</span>
                              <span>&bull;</span>
                              <span className="font-mono text-[10px] transform uppercase tracking-tight">
                                {new Date(todo.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                              </span>
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Display bubble on right */}
                      {!isEditing && (
                        <div className="flex items-center gap-3 shrink-0">
                          {/* Colored priority dot mapping */}
                          <div 
                            className="w-2.5 h-2.5 rounded-full" 
                            style={{ backgroundColor: priorityThemeColors[todo.priority] }}
                            title={`${todo.priority} priority`}
                          />

                          {/* Quick Actions (Visibles on hover) */}
                          <div className="flex items-center gap-1.5 opacity-100 md:opacity-0 group-hover:opacity-100 transition duration-100">
                            <button
                              onClick={() => handleStartEditing(todo)}
                              className="text-[#8C8C8C] hover:text-[#2D2D2D] p-1 rounded transition cursor-pointer"
                              title="Edit item"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteTodo(todo.id)}
                              className="text-[#8C8C8C] hover:text-[#E87E7E] p-1 rounded transition cursor-pointer"
                              title="Remove item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  );
                })}

                {/* If there are no Active items and lists are completely empty */}
                {activeTodos.length === 0 && (
                  <div className="p-10 text-center border border-dashed border-[#E5E5E1] bg-white rounded-sm text-[#8C8C8C] text-sm flex flex-col items-center justify-center gap-3">
                    <CheckSquare className="w-6 h-6 text-[#A3A3A0] stroke-[1.2]" />
                    <div>
                      <p className="font-medium text-[#2D2D2D]">No pending agenda found</p>
                      <p className="text-xs text-[#8C8C8C] mt-1 max-w-xs mx-auto">
                        Add a new task above or navigate category filters to continue planning your day productivity stats.
                      </p>
                    </div>
                  </div>
                )}

                {/* Completed Tasks Header Block */}
                {completedTodos.length > 0 && (
                  <div className="pt-8 pb-3">
                    <p className="text-[10px] text-[#A3A3A0] uppercase tracking-[0.15em] font-bold font-mono">
                      Completed ({completedTodos.length})
                    </p>
                  </div>
                )}

                {/* Completed Items */}
                {completedTodos.map(todo => {
                  return (
                    <motion.div
                      key={todo.id}
                      className="group flex items-center gap-4 p-5 opacity-45 bg-[#EDEDEA]/30 border border-[#EDEDEA]/80 rounded-sm"
                    >
                      {/* Fully checked square marker */}
                      <button
                        type="button"
                        onClick={() => handleToggleComplete(todo.id)}
                        className="w-5 h-5 bg-[#2D2D2D] rounded-sm flex items-center justify-center cursor-pointer shrink-0"
                        title="Mark incomplete"
                      >
                        <Check className="w-3 h-3 text-white stroke-[3]" />
                      </button>

                      <div className="flex-1 min-w-0 pr-2">
                        <p className="text-base font-normal text-[#2D2D2D] line-through truncate break-all decoration-[#8C8C8C]/50">
                          {todo.title}
                        </p>
                        <p className="text-[11px] text-[#8C8C8C] mt-0.5">
                          {todo.category} &bull; Done
                        </p>
                      </div>

                      {/* Quick delete marker */}
                      <button
                        onClick={() => handleDeleteTodo(todo.id)}
                        className="text-[#8C8C8C] hover:text-[#E87E7E] p-1.5 rounded transition opacity-100 md:opacity-0 group-hover:opacity-100 cursor-pointer shrink-0"
                        title="Permanent delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </motion.div>
                  );
                })}

              </AnimatePresence>
            </div>

          </div>
        </div>

        {/* Footnotes Stats Line matching template strictly */}
        <div className="mt-16 flex flex-col sm:flex-row justify-between items-center text-[11.5px] text-[#B2B2AE] uppercase tracking-[0.2em] font-semibold font-mono border-t border-[#E5E5E1] pt-8 gap-4">
          <div className="flex gap-8">
            <span>{activeTodos.length} Pending</span>
            <span>{completedTodos.length} Completed</span>
          </div>
          <div className="flex gap-6">
            {completedTodos.length > 0 && (
              <button
                onClick={handleClearCompleted}
                className="hover:text-[#2D2D2D] cursor-pointer transition text-[#8C8C8C]"
              >
                Clear completed
              </button>
            )}
            {activeTodos.length > 0 && (
              <button
                onClick={handleMarkAllAsCompleted}
                className="hover:text-[#2D2D2D] cursor-pointer transition text-[#8C8C8C]"
              >
                Finish All
              </button>
            )}
          </div>
        </div>

        {/* Dynamic usage tips centered below */}
        <p className="text-center text-[10px] text-[#B2B2AE] uppercase tracking-widest font-mono mt-8 leading-relaxed">
          Double-click any active task to edit. Persistent Local Storage activated.
        </p>

      </div>
    </main>
  );
}
