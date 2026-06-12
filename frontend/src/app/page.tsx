"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { toast } from "sonner";
import {
  Plus, Layout, Bell, Grid3X3, List, CheckCircle2, Circle, Clock, Trash2, Pencil, Calendar, TrendingUp
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import ParticleField from "@/components/ParticleField";
import CommandPalette from "@/components/CommandPalette";

interface Task {
  id: string;
  title: string;
  description?: string;
  status: "pending" | "in_progress" | "completed";
  priority: "low" | "medium" | "high";
  created_at: string;
  updated_at?: string;
  due_date?: string;
}

const API_URL = "http://localhost:8080";

const priorityColors: Record<string, string> = {
  low: "bg-emerald-500", medium: "bg-amber-500", high: "bg-rose-500",
};
const priorityBadge: Record<string, string> = {
  low: "text-emerald-400", medium: "text-amber-400", high: "text-rose-400",
};
const priorityLabels: Record<string, string> = {
  low: "Baixa", medium: "Média", high: "Alta",
};
const statusColors: Record<string, string> = {
  pending: "bg-slate-500/20 text-slate-300 border-slate-500/30",
  in_progress: "bg-blue-500/20 text-blue-300 border-blue-500/30",
  completed: "bg-green-500/20 text-green-300 border-green-500/30",
};

function getWeekDays() {
  const days = [];
  const today = new Date(); today.setHours(0,0,0,0);
  const startOfWeek = new Date(today); startOfWeek.setDate(today.getDate() - today.getDay());
  for (let i = 0; i < 7; i++) { const d = new Date(startOfWeek); d.setDate(startOfWeek.getDate() + i); days.push(d); }
  return days;
}
function isSameDay(a: Date, b: Date) {
  return a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth() && a.getDate()===b.getDate();
}
function getProductivityData(tasks: Task[]) {
  const data: { name: string; concluidas: number; criadas: number }[] = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today); d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    const dayLabel = i===0 ? "Hoje" : i===1 ? "Ontem" : d.toLocaleDateString("pt-BR", { weekday: "short" });
    const concluidas = tasks.filter((t) => t.status === "completed" && t.updated_at && t.updated_at.startsWith(dateStr)).length;
    const criadas = tasks.filter((t) => t.created_at.startsWith(dateStr)).length;
    data.push({ name: dayLabel, concluidas, criadas });
  }
  return data;
}

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [filter, setFilter] = useState<"all" | "pending" | "in_progress" | "completed">("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [formData, setFormData] = useState({ title: "", description: "", priority: "medium" as "low" | "medium" | "high", due_date: "" });

  const fetchTasks = async () => {
    try { const res = await fetch(`${API_URL}/tasks`); const data = await res.json(); setTasks(data); }
    catch (e) { console.error(e); toast.error("Erro ao carregar tarefas"); }
  };

  useEffect(() => {
    const load = async () => {
      try { const res = await fetch(`${API_URL}/tasks`); const data = await res.json(); setTasks(data); }
      catch (e) { console.error(e); toast.error("Erro ao carregar tarefas"); }
    };
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingTask) {
        await fetch(`${API_URL}/tasks/${editingTask.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(formData) });
        toast.success("Tarefa atualizada");
      } else {
        await fetch(`${API_URL}/tasks`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(formData) });
        toast.success("Tarefa criada");
      }
      fetchTasks(); setIsModalOpen(false); setEditingTask(null);
      setFormData({ title: "", description: "", priority: "medium", due_date: "" });
    } catch (e) { console.error(e); toast.error("Erro ao salvar"); }
  };

  const deleteTask = async (id: string) => {
    try { await fetch(`${API_URL}/tasks/${id}`, { method: "DELETE" }); fetchTasks(); toast.success("Tarefa excluída"); }
    catch (e) { console.error(e); toast.error("Erro ao excluir"); }
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setFormData({ title: task.title, description: task.description || "", priority: task.priority, due_date: task.due_date || "" });
    setIsModalOpen(true);
  };

  const updateStatus = async (id: string, status: string) => {
    try { await fetch(`${API_URL}/tasks/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) }); fetchTasks(); toast.success("Status atualizado"); }
    catch (e) { console.error(e); toast.error("Erro ao atualizar status"); }
  };

  const filteredTasks = tasks.filter((task) => filter === "all" || task.status === filter);

  const getUpcomingTasks = () => {
    const now = new Date(); now.setHours(0,0,0,0);
    const threeDaysLater = new Date(now); threeDaysLater.setDate(threeDaysLater.getDate() + 3); threeDaysLater.setHours(23,59,59,999);
    return tasks.filter((task) => {
      if (task.status === "completed" || !task.due_date) return false;
      const due = new Date(task.due_date);
      return due >= now && due <= threeDaysLater;
    }).sort((a, b) => new Date(a.due_date!).getTime() - new Date(b.due_date!).getTime());
  };

  const upcomingTasks = getUpcomingTasks();
  const weekDays = getWeekDays();
  const productivityData = useMemo(() => getProductivityData(tasks), [tasks]);
  const completedCount = tasks.filter((t) => t.status === "completed").length;
  const totalCount = tasks.length;

  return (
    <div className="min-h-screen bg-slate-950 relative overflow-hidden">
      <ParticleField />
      <CommandPalette tasks={tasks}
        onCreateTask={() => { setEditingTask(null); setFormData({ title: "", description: "", priority: "medium", due_date: "" }); setIsModalOpen(true); }}
        onDeleteTask={(id) => deleteTask(id)}
        onUpdateStatus={(id, status) => updateStatus(id, status)}
      />
      <div className="relative z-10 container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -30 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 100, damping: 20 }} className="mb-8">
          <motion.h1 initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1, type: "spring" }}
            className="text-3xl sm:text-5xl font-black text-white mb-2 tracking-tight">
            <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">Task</span> Manager
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="text-slate-400 text-sm">Organize suas demandas com experiência cinematográfica</motion.p>
        </motion.div>

        {/* Stats & Chart */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-8">
          <div className="lg:col-span-1 grid grid-cols-2 gap-4">
            <motion.div whileHover={{ scale: 1.02 }} className="bg-white/5 backdrop-blur-xl rounded-2xl p-5 border border-white/10 shadow-lg">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center"><CheckCircle2 className="w-5 h-5 text-blue-400" /></div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Concluídas</span>
              </div>
              <p className="text-3xl font-black text-white">{completedCount}<span className="text-lg text-slate-500 font-normal">/{totalCount}</span></p>
            </motion.div>
            <motion.div whileHover={{ scale: 1.02 }} className="bg-white/5 backdrop-blur-xl rounded-2xl p-5 border border-white/10 shadow-lg">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center"><Clock className="w-5 h-5 text-amber-400" /></div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Pendentes</span>
              </div>
              <p className="text-3xl font-black text-white">{tasks.filter((t) => t.status === "pending").length}</p>
            </motion.div>
            <motion.div whileHover={{ scale: 1.02 }} className="bg-white/5 backdrop-blur-xl rounded-2xl p-5 border border-white/10 shadow-lg">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center"><Circle className="w-5 h-5 text-purple-400" /></div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Em Progresso</span>
              </div>
              <p className="text-3xl font-black text-white">{tasks.filter((t) => t.status === "in_progress").length}</p>
            </motion.div>
            <motion.div whileHover={{ scale: 1.02 }} className="bg-white/5 backdrop-blur-xl rounded-2xl p-5 border border-white/10 shadow-lg">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-rose-500/20 flex items-center justify-center"><Bell className="w-5 h-5 text-rose-400" /></div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Urgentes</span>
              </div>
              <p className="text-3xl font-black text-white">{upcomingTasks.length}</p>
            </motion.div>
          </div>

          <motion.div whileHover={{ scale: 1.01 }} className="lg:col-span-2 bg-white/5 backdrop-blur-xl rounded-2xl p-6 border border-white/10 shadow-lg">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2"><TrendingUp className="w-4 h-4" /> Produtividade (7 dias)</h3>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={productivityData}>
                <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: "rgba(15,23,42,0.95)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "12px", color: "#fff" }} itemStyle={{ color: "#fff" }} labelStyle={{ color: "#94a3b8" }} />
                <Bar dataKey="concluidas" radius={[6, 6, 0, 0]}>
                  {productivityData.map((_, i) => (
                    <Cell key={i} fill={i === productivityData.length - 1 ? "#60a5fa" : "#3b82f6"} />
                  ))}
                </Bar>
                <Bar dataKey="criadas" fill="rgba(255,255,255,0.1)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </motion.div>
        </motion.div>

        {/* Weekly Calendar */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="bg-white/5 backdrop-blur-xl rounded-2xl p-5 border border-white/10 shadow-lg mb-8">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2"><Calendar className="w-4 h-4" /> Semana Atual</h3>
          <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
            <div className="grid grid-cols-7 gap-2 min-w-[600px] sm:min-w-0">
            {weekDays.map((day, i) => {
              const dayTasks = tasks.filter((t) => t.due_date && isSameDay(new Date(t.due_date), day));
              const isToday = isSameDay(day, new Date());
              return (
                <motion.div key={i} whileHover={{ scale: 1.03 }}
                  className={`rounded-xl p-3 border transition-colors ${isToday ? "bg-blue-500/10 border-blue-500/30" : "bg-white/5 border-white/5 hover:bg-white/10"}`}>
                  <p className={`text-xs font-bold uppercase tracking-wider mb-2 ${isToday ? "text-blue-400" : "text-slate-500"}`}>{day.toLocaleDateString("pt-BR", { weekday: "short" })}</p>
                  <p className={`text-2xl font-black mb-2 ${isToday ? "text-white" : "text-slate-300"}`}>{day.getDate()}</p>
                  <div className="space-y-1">
                    {dayTasks.slice(0, 3).map((t) => (
                      <div key={t.id} className={`text-[10px] truncate px-1.5 py-0.5 rounded font-medium ${priorityBadge[t.priority]} bg-opacity-10 bg-current`}>{t.title}</div>
                    ))}
                    {dayTasks.length > 3 && <p className="text-[10px] text-slate-500 pl-1">+{dayTasks.length - 3} mais</p>}
                  </div>
                </motion.div>
              );
            })}
            </div>
          </div>
        </motion.div>

        {/* Toolbar */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
          className="flex flex-col sm:flex-row gap-3 mb-6 flex-wrap">
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            onClick={() => { setEditingTask(null); setFormData({ title: "", description: "", priority: "medium", due_date: "" }); setIsModalOpen(true); }}
            className="px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-xl hover:from-blue-600 hover:to-purple-600 transition-all font-medium shadow-lg text-sm flex items-center gap-2">
            <Plus className="w-4 h-4" /> Nova Tarefa
          </motion.button>
          <Link href="/board" className="px-5 py-3 bg-white/5 backdrop-blur-md text-slate-300 rounded-xl hover:bg-white/10 transition-colors font-medium shadow-lg border border-white/10 text-center text-sm flex items-center justify-center gap-2">
            <Layout className="w-4 h-4" /> Quadro Kanban
          </Link>
          <div className="flex gap-2 flex-wrap">
            {(["all", "pending", "in_progress", "completed"] as const).map((status) => (
              <motion.button key={status} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => setFilter(status)}
                className={`px-4 py-2 rounded-xl transition-colors font-medium capitalize text-sm border ${filter === status ? "bg-blue-500/20 border-blue-400/40 text-blue-300" : "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10 hover:text-white"}`}>
                {status === "in_progress" ? "Em Progresso" : status === "all" ? "Todas" : status === "pending" ? "Pendentes" : "Concluídas"}
              </motion.button>
            ))}
          </div>
          <div className="flex gap-2 sm:ml-auto items-center">
            <div className="relative">
              <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={() => setIsNotificationOpen(!isNotificationOpen)} title="Notificações"
                className="relative px-3 py-2 rounded-xl transition-colors bg-white/5 backdrop-blur-md border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white">
                <Bell className="w-5 h-5" />
                {upcomingTasks.length > 0 && (
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">{upcomingTasks.length}</motion.span>
                )}
              </motion.button>
              <AnimatePresence>
                {isNotificationOpen && (
                  <motion.div initial={{ opacity: 0, y: -10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.95 }}
                    className="absolute right-0 top-full mt-2 w-80 bg-slate-900/95 backdrop-blur-2xl rounded-xl shadow-2xl border border-white/10 z-50 overflow-hidden">
                    <div className="px-4 py-3 border-b border-white/10 bg-white/5"><h3 className="font-semibold text-white text-sm">Próximas a vencer</h3></div>
                    <div className="max-h-64 overflow-y-auto">
                      {upcomingTasks.length === 0 ? (
                        <p className="px-4 py-6 text-sm text-slate-500 text-center">Nenhuma tarefa próxima a vencer</p>
                      ) : (
                        <ul className="divide-y divide-white/5">
                          {upcomingTasks.map((task) => {
                            const due = new Date(task.due_date!);
                            const today = new Date(); today.setHours(0,0,0,0);
                            const diffDays = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
                            const daysText = diffDays === 0 ? "Hoje" : diffDays === 1 ? "Amanhã" : `Em ${diffDays} dias`;
                            return (
                              <li key={task.id} className="px-4 py-3 hover:bg-white/5 cursor-pointer transition-colors" onClick={() => { openEditModal(task); setIsNotificationOpen(false); }}>
                                <p className="font-medium text-white text-sm truncate">{task.title}</p>
                                <div className="flex items-center gap-2 mt-1">
                                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${priorityBadge[task.priority]}`}>{priorityLabels[task.priority]}</span>
                                  <span className={`text-xs font-medium ${diffDays <= 1 ? "text-red-400" : "text-slate-400"}`}>{daysText} — {due.toLocaleDateString("pt-BR")}</span>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <button onClick={() => setViewMode("grid")} title="Visualização em cards"
              className={`px-3 py-2 rounded-xl transition-colors border text-sm ${viewMode === "grid" ? "bg-blue-500/20 border-blue-400/40 text-blue-300" : "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10"}`}>
              <Grid3X3 className="w-5 h-5" />
            </button>
            <button onClick={() => setViewMode("list")} title="Visualização em lista"
              className={`px-3 py-2 rounded-xl transition-colors border text-sm ${viewMode === "list" ? "bg-blue-500/20 border-blue-400/40 text-blue-300" : "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10"}`}>
              <List className="w-5 h-5" />
            </button>
          </div>
        </motion.div>

        {/* Task List */}
        <AnimatePresence mode="wait">
          {viewMode === "grid" ? (
            <motion.div key="grid" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredTasks.map((task, index) => (
                <motion.div key={task.id} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05, type: "spring", stiffness: 100, damping: 20 }}
                  className="bg-white/5 backdrop-blur-xl rounded-2xl p-6 shadow-lg hover:shadow-2xl transition-all duration-300 border border-white/10 group relative overflow-hidden">
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none">
                    <div className="absolute inset-[-2px] bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 rounded-2xl blur-md" />
                  </div>
                  <div className="relative z-10">
                    <div className="flex items-start justify-between mb-3">
                      <h3 className="text-lg font-bold text-white leading-snug flex-1 pr-2">{task.title}</h3>
                      <span className={`w-3 h-3 rounded-full ${priorityColors[task.priority]} shadow-sm flex-shrink-0 mt-1`} />
                    </div>
                    {task.description && <p className="text-sm text-slate-400 mb-4 line-clamp-2">{task.description}</p>}
                    <div className="flex flex-wrap gap-2 mb-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide border ${priorityBadge[task.priority]} bg-opacity-10 bg-current`}>{priorityLabels[task.priority]}</span>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium border ${statusColors[task.status]}`}>{task.status === "in_progress" ? "Em Progresso" : task.status === "pending" ? "Pendente" : "Concluída"}</span>
                      {task.due_date && <span className="px-3 py-1 rounded-full text-xs font-medium bg-purple-500/10 text-purple-300 border border-purple-500/20">{new Date(task.due_date).toLocaleDateString("pt-BR")}</span>}
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      <select value={task.status} onChange={(e) => updateStatus(task.id, e.target.value)}
                        className="px-3 py-2 rounded-lg border border-white/10 bg-white/5 text-white text-xs focus:ring-2 focus:ring-blue-500/50 appearance-none cursor-pointer hover:bg-white/10 transition-colors">
                        <option value="pending" className="bg-slate-900">Pendente</option>
                        <option value="in_progress" className="bg-slate-900">Em Progresso</option>
                        <option value="completed" className="bg-slate-900">Concluída</option>
                      </select>
                      <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => openEditModal(task)}
                        className="px-3 py-2 bg-white/5 border border-white/10 text-slate-300 rounded-lg hover:bg-white/10 transition-colors text-xs font-medium flex items-center gap-1"><Pencil className="w-3 h-3" /> Editar</motion.button>
                      <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => deleteTask(task.id)}
                        className="px-3 py-2 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg hover:bg-red-500/20 transition-colors text-xs font-medium flex items-center gap-1"><Trash2 className="w-3 h-3" /> Excluir</motion.button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          ) : (
            <motion.div key="list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="bg-white/5 backdrop-blur-xl rounded-2xl shadow-lg border border-white/10 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-white/5 border-b border-white/10">
                    <tr>
                      <th className="text-left px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Título</th>
                      <th className="text-left px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Prioridade</th>
                      <th className="text-left px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Status</th>
                      <th className="text-left px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Vencimento</th>
                      <th className="text-right px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    <AnimatePresence>
                      {filteredTasks.map((task) => (
                        <motion.tr key={task.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="hover:bg-white/5 transition-colors">
                          <td className="px-6 py-4"><div><p className="font-medium text-white text-sm">{task.title}</p>{task.description && <p className="text-xs text-slate-500 mt-1 line-clamp-1">{task.description}</p>}</div></td>
                          <td className="px-6 py-4"><span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide border ${priorityBadge[task.priority]} bg-opacity-10 bg-current`}><span className={`w-2 h-2 rounded-full ${priorityColors[task.priority]}`} />{priorityLabels[task.priority]}</span></td>
                          <td className="px-6 py-4">
                            <select value={task.status} onChange={(e) => updateStatus(task.id, e.target.value)}
                              className="px-2 py-1.5 rounded-lg border border-white/10 bg-white/5 text-white text-xs focus:ring-2 focus:ring-blue-500/50 appearance-none cursor-pointer hover:bg-white/10 transition-colors">
                              <option value="pending" className="bg-slate-900">Pendente</option>
                              <option value="in_progress" className="bg-slate-900">Em Progresso</option>
                              <option value="completed" className="bg-slate-900">Concluída</option>
                            </select>
                          </td>
                          <td className="px-6 py-4 text-xs text-slate-400">{task.due_date ? new Date(task.due_date).toLocaleDateString("pt-BR") : "—"}</td>
                          <td className="px-6 py-4">
                            <div className="flex gap-2 justify-end">
                              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => openEditModal(task)}
                                className="px-3 py-1.5 bg-white/5 border border-white/10 text-slate-300 rounded-lg hover:bg-white/10 transition-colors text-xs font-medium flex items-center gap-1"><Pencil className="w-3 h-3" /> Editar</motion.button>
                              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => deleteTask(task.id)}
                                className="px-3 py-1.5 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg hover:bg-red-500/20 transition-colors text-xs font-medium flex items-center gap-1"><Trash2 className="w-3 h-3" /> Excluir</motion.button>
                            </div>
                          </td>
                        </motion.tr>
                      ))}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {filteredTasks.length === 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16 text-slate-500">
            <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 3, repeat: Infinity }} className="mb-4">
              <CheckCircle2 className="w-12 h-12 mx-auto text-slate-600" />
            </motion.div>
            <p className="text-lg font-medium">Nenhuma tarefa encontrada</p>
            <p className="text-sm mt-1">Crie uma nova tarefa para começar</p>
          </motion.div>
        )}

        {/* Modal */}
        <AnimatePresence>
          {isModalOpen && (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40" onClick={() => setIsModalOpen(false)} />
              <motion.div initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0, y: 20 }}
                transition={{ type: "spring", stiffness: 200, damping: 25 }}
                className="fixed inset-0 flex items-center justify-center p-4 z-50 pointer-events-none"
                onClick={() => setIsModalOpen(false)}>
                <div className="bg-slate-900/95 backdrop-blur-2xl rounded-2xl p-6 sm:p-8 w-full max-w-md shadow-2xl border border-white/10 pointer-events-auto"
                  onClick={(e) => e.stopPropagation()}>
                  <h2 className="text-2xl font-black text-white mb-6">{editingTask ? "Editar Tarefa" : "Nova Tarefa"}</h2>
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-2">Título</label>
                      <input type="text" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl border border-white/10 bg-white/5 backdrop-blur-md text-white text-sm focus:ring-2 focus:ring-blue-500/50 placeholder:text-slate-500 transition-all hover:bg-white/10"
                        required placeholder="Digite o título da tarefa" />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-2">Descrição</label>
                      <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl border border-white/10 bg-white/5 backdrop-blur-md text-white text-sm focus:ring-2 focus:ring-blue-500/50 resize-none placeholder:text-slate-500 transition-all hover:bg-white/10"
                        rows={3} placeholder="Adicione uma descrição (opcional)" />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-2">Prioridade</label>
                      <div className="flex gap-2">
                        {(["low", "medium", "high"] as const).map((p) => (
                          <button key={p} type="button" onClick={() => setFormData({ ...formData, priority: p })}
                            className={`flex-1 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors border ${formData.priority === p ? "bg-blue-500/20 border-blue-400/40 text-blue-300" : "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10"}`}>
                            <span className={`inline-block w-2 h-2 rounded-full mr-2 ${priorityColors[p]}`} />{priorityLabels[p]}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-2">Data de Vencimento</label>
                      <input type="date" value={formData.due_date} onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl border border-white/10 bg-white/5 backdrop-blur-md text-white text-sm focus:ring-2 focus:ring-blue-500/50 [color-scheme:dark] transition-all hover:bg-white/10" />
                    </div>
                    <div className="flex gap-3 pt-2">
                      <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} type="submit"
                        className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-xl hover:from-blue-600 hover:to-purple-600 transition-all font-medium shadow-lg">
                        {editingTask ? "Atualizar" : "Criar"}
                      </motion.button>
                      <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} type="button" onClick={() => setIsModalOpen(false)}
                        className="flex-1 px-4 py-3 bg-white/5 border border-white/10 text-slate-300 rounded-xl hover:bg-white/10 transition-colors font-medium">
                        Cancelar
                      </motion.button>
                    </div>
                  </form>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
