"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from "framer-motion";
import Link from "next/link";
import { toast } from "sonner";
import { Search, ArrowLeft, Plus, X, Calendar, Trash2 } from "lucide-react";
import { DndContext, closestCorners, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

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

const columnDefs = [
  { id: "pending" as const, title: "A Fazer", accent: "border-t-slate-400" },
  { id: "in_progress" as const, title: "Em Progresso", accent: "border-t-blue-400" },
  { id: "completed" as const, title: "Concluído", accent: "border-t-green-400" },
];

const priorityColors: Record<string, string> = {
  low: "bg-emerald-500", medium: "bg-amber-500", high: "bg-rose-500",
};
const priorityBadge: Record<string, string> = {
  low: "text-emerald-400", medium: "text-amber-400", high: "text-rose-400",
};
const priorityLabels: Record<string, string> = {
  low: "Baixa", medium: "Média", high: "Alta",
};

function TiltCard({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0.5);
  const y = useMotionValue(0.5);
  const rotateX = useSpring(useTransform(y, [0, 1], [10, -10]), { stiffness: 300, damping: 30 });
  const rotateY = useSpring(useTransform(x, [0, 1], [-10, 10]), { stiffness: 300, damping: 30 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    x.set((e.clientX - rect.left) / rect.width);
    y.set((e.clientY - rect.top) / rect.height);
  };
  const handleMouseLeave = () => { x.set(0.5); y.set(0.5); };

  return (
    <motion.div ref={ref} onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave}
      style={{ rotateX, rotateY, transformStyle: "preserve-3d", perspective: 800 }}
      className={className}>
      {children}
    </motion.div>
  );
}

function MagneticButton({ children, className, onClick }: { children: React.ReactNode; className?: string; onClick?: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 150, damping: 15 });
  const springY = useSpring(y, { stiffness: 150, damping: 15 });

  const handleMouseMove = (e: React.MouseEvent) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    x.set((e.clientX - rect.left - rect.width / 2) * 0.3);
    y.set((e.clientY - rect.top - rect.height / 2) * 0.3);
  };
  const handleMouseLeave = () => { x.set(0); y.set(0); };

  return (
    <motion.button ref={ref} style={{ x: springX, y: springY }}
      onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave} onClick={onClick}
      className={className}>
      {children}
    </motion.button>
  );
}

function AmbientOrb({ className, duration = 8 }: { className?: string; duration?: number }) {
  return (
    <motion.div animate={{ x: [0, 30, -20, 0], y: [0, -40, 20, 0], scale: [1, 1.2, 0.9, 1] }}
      transition={{ duration, repeat: Infinity, ease: "easeInOut" }}
      className={`absolute rounded-full blur-3xl pointer-events-none ${className}`} />
  );
}

function SortableTaskCard({ task, onClick, onDelete, index }: { task: Task; onClick: (task: Task) => void; onDelete: (id: string) => void; index: number }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <motion.div ref={setNodeRef} style={style} initial={{ opacity: 0, y: 40, rotateX: -15 }}
      animate={{ opacity: isDragging ? 0.5 : 1, y: isDragging ? 0 : [0, -3, 0], rotateX: 0, z: isDragging ? 50 : 0 }}
      exit={{ opacity: 0, y: -20, scale: 0.9 }}
      transition={{ opacity: { duration: 0.2 }, y: { duration: 0.5, delay: index * 0.05, repeat: Infinity, repeatDelay: 3, ease: "easeInOut" }, rotateX: { type: "spring", stiffness: 200, damping: 20 } }}
      className="group relative" {...attributes} {...listeners}>
      <TiltCard className="relative">
        <div onClick={() => onClick(task)}
          className="bg-white/10 dark:bg-white/5 backdrop-blur-lg rounded-xl p-4 shadow-lg hover:shadow-2xl transition-all duration-300 border border-white/10 cursor-pointer overflow-hidden relative">
          <motion.div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none">
            <div className="absolute inset-[-2px] bg-gradient-to-r from-blue-500/20 via-purple-500/20 to-pink-500/20 rounded-xl blur-md" />
          </motion.div>
          <div className="relative z-10">
            {task.priority === "high" && (
              <motion.div animate={{ opacity: [0.6, 1, 0.6] }} transition={{ duration: 2, repeat: Infinity }}
                className={`h-1 w-full rounded-full mb-3 ${priorityColors[task.priority]}`} />
            )}
            <h3 className="font-bold text-white text-sm leading-snug mb-2 pr-6">{task.title}</h3>
            {task.description && (
              <p className="text-xs text-slate-400 mb-3 line-clamp-2">{task.description}</p>
            )}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <motion.span whileHover={{ scale: 1.3 }} className={`w-3 h-3 rounded-full ${priorityColors[task.priority]} shadow-sm`} />
                <span className={`text-[11px] uppercase font-bold tracking-wider ${priorityBadge[task.priority]}`}>{priorityLabels[task.priority]}</span>
              </div>
              {task.due_date && (
                <span className="text-[11px] text-slate-500 flex items-center gap-1 font-medium">
                  <Calendar className="w-3 h-3" />
                  {new Date(task.due_date).toLocaleDateString("pt-BR")}
                </span>
              )}
            </div>
          </div>
        </div>
      </TiltCard>
      <motion.button whileHover={{ scale: 1.1, rotate: 90 }} whileTap={{ scale: 0.9 }}
        onClick={(e) => { e.stopPropagation(); onDelete(task.id); }}
        className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-full hover:bg-red-500/20 text-slate-500 hover:text-red-400 z-20">
        <X className="w-3.5 h-3.5" />
      </motion.button>
    </motion.div>
  );
}

export default function Board() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [search, setSearch] = useState("");
  const [detailTask, setDetailTask] = useState<Task | null>(null);
  const [addingColumn, setAddingColumn] = useState<string | null>(null);
  const [newCardTitle, setNewCardTitle] = useState("");
  const [newCardDescription, setNewCardDescription] = useState("");
  const [newCardPriority, setNewCardPriority] = useState<"low" | "medium" | "high">("medium");
  const [isCreating, setIsCreating] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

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

  const filteredTasks = useMemo(() => {
    if (!search.trim()) return tasks;
    const q = search.toLowerCase();
    return tasks.filter(t => t.title.toLowerCase().includes(q) || (t.description && t.description.toLowerCase().includes(q)));
  }, [tasks, search]);

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const taskId = active.id as string;
    const overId = over.id as string;
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    let newStatus = overId;
    if (!["pending", "in_progress", "completed"].includes(newStatus)) {
      const overTask = tasks.find((t) => t.id === overId);
      if (!overTask) return;
      newStatus = overTask.status;
    }
    if (newStatus === task.status) return;
    try {
      await fetch(`${API_URL}/tasks/${taskId}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: newStatus }) });
      fetchTasks(); toast.success("Card movido");
    } catch (e) { console.error(e); toast.error("Erro ao mover card"); }
  };

  const deleteTask = async (id: string) => {
    try { await fetch(`${API_URL}/tasks/${id}`, { method: "DELETE" }); fetchTasks(); toast.success("Card excluído"); }
    catch (e) { console.error(e); toast.error("Erro ao excluir"); }
  };

  const createTaskInline = async (e: React.FormEvent, status: string) => {
    e.preventDefault();
    if (!newCardTitle.trim()) return;
    setIsCreating(true);
    try {
      await fetch(`${API_URL}/tasks`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: newCardTitle.trim(), description: newCardDescription.trim(), priority: newCardPriority, due_date: undefined, status }) });
      setNewCardTitle(""); setNewCardDescription(""); setNewCardPriority("medium"); setAddingColumn(null); fetchTasks(); toast.success("Card criado");
    } catch (e) { console.error(e); toast.error("Erro ao criar card"); }
    finally { setIsCreating(false); }
  };

  const updateTask = async (task: Task, updates: Partial<Task>) => {
    try { await fetch(`${API_URL}/tasks/${task.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(updates) }); fetchTasks(); toast.success("Card atualizado"); }
    catch (e) { console.error(e); toast.error("Erro ao atualizar"); }
  };

  const getTasksByStatus = (status: string) =>
    filteredTasks.filter((t) => t.status === status).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  return (
    <div className="min-h-screen bg-slate-950 relative overflow-hidden">
      <div className="fixed inset-0 pointer-events-none">
        <AmbientOrb className="w-96 h-96 bg-blue-600/20 top-[-10%] left-[-10%]" duration={12} />
        <AmbientOrb className="w-80 h-80 bg-purple-600/15 top-[40%] right-[-5%]" duration={10} />
        <AmbientOrb className="w-72 h-72 bg-pink-600/10 bottom-[-10%] left-[30%]" duration={14} />
        <AmbientOrb className="w-64 h-64 bg-emerald-600/10 top-[20%] left-[60%]" duration={9} />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900/50 via-slate-950/80 to-slate-950" />
      </div>

      <div className="relative z-10 container mx-auto px-4 py-6 max-w-7xl min-h-screen flex flex-col">
        <motion.div initial={{ opacity: 0, y: -30 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 100, damping: 20 }}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 flex-shrink-0">
          <div>
            <motion.h1 initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1, type: "spring" }}
              className="text-2xl sm:text-4xl font-black text-white mb-1 tracking-tight">
              <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">Quadro</span> Kanban
            </motion.h1>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="text-slate-400 text-sm">Organize suas tarefas em um dashboard 3D vivo</motion.p>
          </div>
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2, type: "spring" }} className="flex gap-3 flex-wrap">
            <div className="relative w-full sm:w-auto">
              <motion.div whileHover={{ scale: 1.02 }} className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
                <input type="text" placeholder="Buscar cards..." value={search} onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 pr-8 py-2.5 rounded-xl bg-white/5 backdrop-blur-md border border-white/10 text-white text-sm focus:ring-2 focus:ring-blue-500/50 w-full sm:w-64 shadow-lg transition-all" />
              </motion.div>
              {search && <motion.button initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"><X className="w-4 h-4" /></motion.button>}
            </div>
            <MagneticButton className="px-4 py-2.5 bg-white/5 backdrop-blur-md text-slate-300 rounded-xl hover:bg-white/10 transition-colors font-medium text-sm shadow-lg border border-white/10">
              <Link href="/" className="flex items-center gap-1"><ArrowLeft className="w-4 h-4" /> Lista</Link>
            </MagneticButton>
          </motion.div>
        </motion.div>

        <div className="flex-1 min-h-0" style={{ perspective: 1400 }}>
          <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={handleDragEnd}>
            <motion.div initial={{ opacity: 0, rotateX: 5 }} animate={{ opacity: 1, rotateX: 0 }} transition={{ duration: 0.8, type: "spring", stiffness: 60 }}
              className="flex gap-5 overflow-x-auto pb-2 h-full" style={{ transformStyle: "preserve-3d" }}>
              {columnDefs.map((column, colIndex) => (
                <motion.div key={column.id} initial={{ opacity: 0, y: 60, rotateY: -5 }} animate={{ opacity: 1, y: 0, rotateY: 0 }}
                  transition={{ delay: colIndex * 0.15, type: "spring", stiffness: 80, damping: 20 }}
                  className={`flex-shrink-0 w-72 flex flex-col max-h-full bg-white/5 backdrop-blur-xl rounded-2xl shadow-2xl border-t-4 ${column.accent} border border-white/10`}
                  style={{ transformStyle: "preserve-3d" }}>
                  <div className="px-4 py-4 flex items-center justify-between border-b border-white/5">
                    <motion.h2 className="font-bold text-white/90 text-sm uppercase tracking-widest">{column.title}</motion.h2>
                    <motion.span whileHover={{ scale: 1.2 }} className="bg-white/10 text-white/70 text-xs font-bold px-3 py-1 rounded-full backdrop-blur-sm border border-white/10">{getTasksByStatus(column.id).length}</motion.span>
                  </div>
                  <SortableContext items={getTasksByStatus(column.id).map((t) => t.id)} strategy={verticalListSortingStrategy}>
                    <div className="px-3 pb-3 space-y-3 overflow-y-auto flex-1 min-h-0">
                      <AnimatePresence mode="popLayout">
                        {getTasksByStatus(column.id).map((task, index) => (
                          <SortableTaskCard key={task.id} task={task} onClick={setDetailTask} onDelete={deleteTask} index={index} />
                        ))}
                      </AnimatePresence>
                      {getTasksByStatus(column.id).length === 0 && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-12 text-slate-500 text-xs border-2 border-dashed border-white/10 rounded-xl backdrop-blur-sm">
                          <motion.div animate={{ y: [0, -5, 0] }} transition={{ duration: 3, repeat: Infinity }} className="mb-2">
                            <Plus className="w-6 h-6 mx-auto text-slate-600" />
                          </motion.div>
                          Arraste cards aqui
                        </motion.div>
                      )}
                    </div>
                  </SortableContext>
                  <div className="px-3 pb-3">
                    <AnimatePresence mode="wait">
                      {addingColumn === column.id ? (
                        <motion.form key="form" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                          onSubmit={(e) => createTaskInline(e, column.id)} className="space-y-2">
                          <textarea autoFocus value={newCardTitle} onChange={(e) => setNewCardTitle(e.target.value)}
                            onKeyDown={(e) => { if (e.key === "Escape") { setAddingColumn(null); setNewCardTitle(""); setNewCardDescription(""); } }}
                            placeholder="Insira um título..." rows={2}
                            className="w-full px-3 py-2 rounded-xl border border-white/10 bg-white/10 backdrop-blur-md text-white text-sm focus:ring-2 focus:ring-blue-500/50 resize-none placeholder:text-slate-500" />
                          <textarea value={newCardDescription} onChange={(e) => setNewCardDescription(e.target.value)}
                            placeholder="Digite a Descrição..." rows={2}
                            className="w-full px-3 py-2 rounded-xl border border-white/10 bg-white/10 backdrop-blur-md text-white text-sm focus:ring-2 focus:ring-blue-500/50 resize-none placeholder:text-slate-500" />
                          <div className="flex gap-2">
                            {(["low", "medium", "high"] as const).map((p) => (
                              <button key={p} type="button" onClick={() => setNewCardPriority(p)}
                                className={`flex-1 px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-wide transition-colors border ${newCardPriority === p ? "bg-blue-500/20 border-blue-400/40 text-blue-300" : "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10"}`}>
                                <span className={`inline-block w-2 h-2 rounded-full mr-1.5 ${priorityColors[p]}`} />{priorityLabels[p]}
                              </button>
                            ))}
                          </div>
                          <div className="flex gap-2">
                            <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} type="submit" disabled={isCreating || !newCardTitle.trim()}
                              className="px-3 py-1.5 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-lg text-sm font-medium hover:from-blue-600 hover:to-purple-600 disabled:opacity-50 shadow-lg">{isCreating ? "..." : "Adicionar"}</motion.button>
                            <button type="button" onClick={() => { setAddingColumn(null); setNewCardTitle(""); setNewCardDescription(""); setNewCardPriority("medium"); }} className="px-3 py-1.5 text-slate-400 hover:text-white text-sm font-medium">Cancelar</button>
                          </div>
                        </motion.form>
                      ) : (
                        <motion.button key="button" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                          whileHover={{ scale: 1.02, backgroundColor: "rgba(255,255,255,0.1)" }} whileTap={{ scale: 0.98 }}
                          onClick={() => setAddingColumn(column.id)}
                          className="w-full flex items-center gap-2 px-3 py-2.5 text-slate-400 hover:text-white rounded-xl transition-colors text-sm font-medium backdrop-blur-sm">
                          <motion.div whileHover={{ rotate: 90 }} transition={{ duration: 0.2 }}><Plus className="w-4 h-4" /></motion.div>
                          Adicionar card
                        </motion.button>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </DndContext>
        </div>
      </div>

      <AnimatePresence>
        {detailTask && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40" onClick={() => setDetailTask(null)} />
            <motion.div initial={{ x: "100%", rotateY: -10 }} animate={{ x: 0, rotateY: 0 }} exit={{ x: "100%", rotateY: -10 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 h-full w-full sm:w-[480px] bg-slate-900/95 backdrop-blur-2xl border-l border-white/10 shadow-2xl z-50 overflow-y-auto"
              style={{ transformStyle: "preserve-3d", perspective: 1000 }}>
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="p-8 space-y-8">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <motion.span initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
                      className={`text-[11px] uppercase font-bold tracking-widest ${priorityBadge[detailTask.priority]}`}>{priorityLabels[detailTask.priority]} Prioridade</motion.span>
                    <motion.h2 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
                      className="text-2xl font-black text-white mt-2 leading-tight">{detailTask.title}</motion.h2>
                  </div>
                  <motion.button whileHover={{ scale: 1.1, rotate: 90 }} whileTap={{ scale: 0.9 }}
                    onClick={() => setDetailTask(null)} className="p-2 rounded-xl hover:bg-white/10 text-slate-400 hover:text-white transition-colors">
                    <X className="w-5 h-5" />
                  </motion.button>
                </div>

                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-3">Status</label>
                  <select value={detailTask.status} onChange={(e) => { updateTask(detailTask, { status: e.target.value as Task["status"] }); setDetailTask({ ...detailTask, status: e.target.value as Task["status"] }); }}
                    className="w-full px-4 py-3 rounded-xl border border-white/10 bg-white/5 backdrop-blur-md text-white text-sm focus:ring-2 focus:ring-blue-500/50 appearance-none cursor-pointer transition-all hover:bg-white/10">
                    <option value="pending" className="bg-slate-900">A Fazer</option>
                    <option value="in_progress" className="bg-slate-900">Em Progresso</option>
                    <option value="completed" className="bg-slate-900">Concluído</option>
                  </select>
                </motion.div>

                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-3">Descrição</label>
                  <textarea defaultValue={detailTask.description || ""} rows={5}
                    onBlur={(e) => { if (e.target.value !== (detailTask.description || "")) { updateTask(detailTask, { description: e.target.value }); setDetailTask({ ...detailTask, description: e.target.value }); } }}
                    placeholder="Adicione uma descrição..."
                    className="w-full px-4 py-3 rounded-xl border border-white/10 bg-white/5 backdrop-blur-md text-white text-sm focus:ring-2 focus:ring-blue-500/50 resize-none placeholder:text-slate-500" />
                </motion.div>

                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-3">Prioridade</label>
                  <div className="flex gap-2">
                    {(["low", "medium", "high"] as const).map((p) => (
                      <motion.button key={p} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                        onClick={() => { updateTask(detailTask, { priority: p }); setDetailTask({ ...detailTask, priority: p }); }}
                        className={`flex-1 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors border ${detailTask.priority === p ? "bg-blue-500/20 border-blue-400/40 text-blue-300" : "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10"}`}>
                        <span className={`inline-block w-2 h-2 rounded-full mr-2 ${priorityColors[p]}`} />{priorityLabels[p]}
                      </motion.button>
                    ))}
                  </div>
                </motion.div>

                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }}>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-3">Data de Vencimento</label>
                  <input type="date" value={detailTask.due_date || ""}
                    onChange={(e) => { updateTask(detailTask, { due_date: e.target.value || undefined }); setDetailTask({ ...detailTask, due_date: e.target.value || undefined }); }}
                    className="w-full px-4 py-3 rounded-xl border border-white/10 bg-white/5 backdrop-blur-md text-white text-sm focus:ring-2 focus:ring-blue-500/50 [color-scheme:dark]" />
                </motion.div>

                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="pt-4 border-t border-white/10">
                  <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                    onClick={() => { deleteTask(detailTask.id); setDetailTask(null); }}
                    className="w-full px-4 py-3 bg-red-500/10 text-red-400 rounded-xl hover:bg-red-500/20 transition-colors text-sm font-medium flex items-center justify-center gap-2 border border-red-500/20">
                    <Trash2 className="w-4 h-4" />
                    Excluir Card
                  </motion.button>
                </motion.div>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
