"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Layout, CheckCircle, Circle, Clock, Plus, Trash2, ArrowRight } from "lucide-react";

interface Task {
  id: string;
  title: string;
  status: "pending" | "in_progress" | "completed";
  priority: "low" | "medium" | "high";
}

interface CommandPaletteProps {
  tasks: Task[];
  onCreateTask?: () => void;
  onDeleteTask?: (id: string) => void;
  onUpdateStatus?: (id: string, status: string) => void;
}

export default function CommandPalette({ tasks, onCreateTask, onDeleteTask, onUpdateStatus }: CommandPaletteProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const router = useRouter();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const filteredTasks = tasks.filter((t) =>
    t.title.toLowerCase().includes(search.toLowerCase())
  );

  const statusLabel = (s: string) =>
    s === "pending" ? "Pendente" : s === "in_progress" ? "Em Progresso" : "Concluída";

  const priorityIcon = (p: string) =>
    p === "high" ? "🔴" : p === "medium" ? "🟡" : "🟢";

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            onClick={() => setOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="fixed top-[20%] left-1/2 -translate-x-1/2 w-full max-w-2xl z-50 px-4"
          >
            <Command
              className="bg-slate-900/95 backdrop-blur-2xl rounded-2xl shadow-2xl border border-white/10 overflow-hidden"
              onKeyDown={(e) => {
                if (e.key === "Escape") setOpen(false);
              }}
            >
              <div className="flex items-center border-b border-white/10 px-4 py-3">
                <Search className="w-5 h-5 text-slate-400 mr-3" />
                <Command.Input
                  placeholder="Buscar tarefas, navegar, executar ações..."
                  className="flex-1 bg-transparent text-white placeholder:text-slate-500 outline-none text-sm"
                  value={search}
                  onValueChange={setSearch}
                />
                <kbd className="px-2 py-1 rounded bg-white/5 border border-white/10 text-[10px] text-slate-400 font-mono">
                  ESC
                </kbd>
              </div>

              <Command.List className="max-h-[400px] overflow-y-auto p-2">
                <Command.Empty className="py-8 text-center text-slate-500 text-sm">
                  Nenhum resultado encontrado
                </Command.Empty>

                <Command.Group
                  heading="Navegação"
                  className="px-2 py-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest"
                >
                  <Command.Item
                    onSelect={() => {
                      router.push("/");
                      setOpen(false);
                    }}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-300 hover:bg-white/5 cursor-pointer transition-colors"
                  >
                    <Layout className="w-4 h-4 text-blue-400" />
                    <span>Ir para Lista de Tarefas</span>
                    <ArrowRight className="w-3 h-3 ml-auto text-slate-500" />
                  </Command.Item>
                  <Command.Item
                    onSelect={() => {
                      router.push("/board");
                      setOpen(false);
                    }}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-300 hover:bg-white/5 cursor-pointer transition-colors"
                  >
                    <Layout className="w-4 h-4 text-purple-400" />
                    <span>Ir para Quadro Kanban</span>
                    <ArrowRight className="w-3 h-3 ml-auto text-slate-500" />
                  </Command.Item>
                </Command.Group>

                {onCreateTask && (
                  <Command.Group
                    heading="Ações"
                    className="px-2 py-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest"
                  >
                    <Command.Item
                      onSelect={() => {
                        onCreateTask();
                        setOpen(false);
                      }}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-300 hover:bg-white/5 cursor-pointer transition-colors"
                    >
                      <Plus className="w-4 h-4 text-green-400" />
                      <span>Criar Nova Tarefa</span>
                    </Command.Item>
                  </Command.Group>
                )}

                {filteredTasks.length > 0 && (
                  <Command.Group
                    heading="Tarefas"
                    className="px-2 py-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest"
                  >
                    {filteredTasks.map((task) => (
                      <Command.Item
                        key={task.id}
                        onSelect={() => {
                          setOpen(false);
                        }}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-300 hover:bg-white/5 cursor-pointer transition-colors group"
                      >
                        <span className="text-xs">{priorityIcon(task.priority)}</span>
                        <span className="flex-1 truncate">{task.title}</span>
                        <span className="text-xs text-slate-500">
                          {statusLabel(task.status)}
                        </span>
                        {onUpdateStatus && task.status !== "completed" && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onUpdateStatus(task.id, "completed");
                            }}
                            className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-green-500/20 text-green-400 transition-opacity"
                            title="Marcar como concluída"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                        )}
                        {onDeleteTask && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteTask(task.id);
                            }}
                            className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-500/20 text-red-400 transition-opacity"
                            title="Excluir"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </Command.Item>
                    ))}
                  </Command.Group>
                )}

                <Command.Group
                  heading="Filtros Rápidos"
                  className="px-2 py-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest"
                >
                  <Command.Item
                    onSelect={() => setOpen(false)}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-300 hover:bg-white/5 cursor-pointer transition-colors"
                  >
                    <Circle className="w-4 h-4 text-slate-400" />
                    <span>Tarefas Pendentes</span>
                  </Command.Item>
                  <Command.Item
                    onSelect={() => setOpen(false)}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-300 hover:bg-white/5 cursor-pointer transition-colors"
                  >
                    <Clock className="w-4 h-4 text-blue-400" />
                    <span>Em Progresso</span>
                  </Command.Item>
                  <Command.Item
                    onSelect={() => setOpen(false)}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-300 hover:bg-white/5 cursor-pointer transition-colors"
                  >
                    <CheckCircle className="w-4 h-4 text-green-400" />
                    <span>Concluídas</span>
                  </Command.Item>
                </Command.Group>
              </Command.List>

              <div className="border-t border-white/10 px-4 py-2 flex items-center gap-4 text-[10px] text-slate-500">
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 font-mono">
                    ↑↓
                  </kbd>{" "}
                  Navegar
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 font-mono">
                    Enter
                  </kbd>{" "}
                  Selecionar
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 font-mono">
                    Ctrl K
                  </kbd>{" "}
                  Abrir
                </span>
              </div>
            </Command>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
