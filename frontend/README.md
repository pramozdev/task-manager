# Task Manager — Frontend

Interface de usuario imersiva para gerenciamento de tarefas, construida com **Next.js 16**, **React 19**, **TypeScript 5** e **Tailwind CSS 4**.

## Features

### Dashboard Cinematico (`/`)

- Estatisticas em tempo real (concluidas, pendentes, em progresso, urgentes)
- Grafico de produtividade dos ultimos 7 dias via **Recharts**
- Calendario semanal com badges de tarefas por prioridade
- Notificacoes de tarefas proximas a vencer
- Filtros por status e toggle grid/lista
- Modal glassmorphism para criar/editar tarefas

### Quadro Kanban 3D (`/board`)

- **Drag & Drop** nativo via @dnd-kit com sorteamento vertical
- **Tilt Cards** — efeito de inclinacao 3D nos cards baseado na posicao do mouse
- **Magnetic Buttons** — botoes que atraem o cursor
- **Ambient Orbs** — esferas coloridas flutuando no background
- Inline card creation com titulo, descricao e prioridade
- Drawer de detalhes com transicao 3D (slide + rotateY)
- Busca em tempo real nos cards

### Background 3D Global

- **400 particulas** animadas com cores sortidas (azul, roxo, rosa, emerald)
- **Orbes metalicos** flutuantes em orbita via sine/cosine
- Renderizado via **@react-three/fiber** com blending aditivo

### Command Palette

- Atalho `Ctrl+K` para abrir overlay de busca global
- Lista de tarefas com acoes inline (concluir, excluir)
- Navegacao rapida entre paginas
- Filtros rapidos por status

### UX Details

- **Sonner Toasts** — notificacoes elegantes em todas as operacoes CRUD
- **Glassmorphism** — backdrop-blur, bordas brancas/10, sombras sutis
- **Responsivo** — grid adaptativo, scroll horizontal em calendario, flex-wrap em toolbars
- **Dark Mode** — design system escuro consistente em todas as paginas
- **Lucide Icons** — icones vetoriais consistentes, substituindo todos os SVGs manuais

## Estrutura de Componentes

```text
src/
├── app/
│   ├── page.tsx        # Dashboard com stats, chart, calendar
│   ├── board/page.tsx  # Kanban 3D com DnD, tilt cards, drawer
│   ├── layout.tsx      # Root layout + Sonner Toaster
│   └── globals.css     # Tailwind v4 + tema dark
│
└── components/
    ├── ParticleField.tsx    # Cena R3F: particulas + orbes
    └── CommandPalette.tsx   # Cmdk: busca global + atalhos
```

## Scripts

```bash
npm run dev      # Servidor de desenvolvimento (Turbopack)
npm run build    # Build de producao
npm run lint     # ESLint
```

## Dependencias Principais

| Pacote               | Versao | Funcao                           |
| -------------------- | ------ | -------------------------------- |
| next                 | 16.2.9 | Framework React                  |
| react                | 19.2.4 | UI library                       |
| framer-motion        | 12.x   | Animacoes declarativas           |
| @react-three/fiber   | 9.x    | Renderer React para Three.js     |
| @react-three/drei    | 10.x   | Helpers R3F                      |
| three                | 0.184  | Engine 3D                        |
| @dnd-kit/core        | 6.x    | Drag & drop                      |
| @dnd-kit/sortable    | 10.x   | Sorteamento DnD                  |
| cmdk                 | 1.x    | Command palette                  |
| sonner               | 2.x    | Toast notifications              |
| recharts             | 3.x    | Graficos                         |
| lucide-react         | 1.x    | Icones                           |

## API

O frontend consome a API REST do backend em `http://localhost:8080`.

Endpoints utilizados:

- `GET /tasks` — carregar todas as tarefas
- `POST /tasks` — criar tarefa
- `PUT /tasks/{id}` — atualizar tarefa
- `DELETE /tasks/{id}` — excluir tarefa

> A constante `API_URL` esta definida nos arquivos `page.tsx` e `board/page.tsx`.
