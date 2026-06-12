# Task Manager — Backend API

API REST para gerenciamento de tarefas construída com **FastAPI**, **SQLAlchemy** e **Pydantic**.

## Stack

- **FastAPI** — Framework web moderno e rápido para Python
- **SQLAlchemy** — ORM para mapeamento objeto-relacional
- **Pydantic** — Validação e serialização de dados
- **Uvicorn** — Servidor ASGI de alta performance
- **SQLite** (padrão) — Banco de dados em arquivo para desenvolvimento
- **PostgreSQL** (opcional) — Banco de dados relacional para produção

## Estrutura

```
backend/
├── main.py          # Aplicação FastAPI e rotas REST
├── models.py        # Modelos SQLAlchemy (ORM)
├── schemas.py       # Schemas Pydantic (validação/serialização)
├── database.py      # Configuração de conexão e sessões
└── requirements.txt # Dependências Python
```

## Instalação

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate
# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
```

## Execução

### Desenvolvimento
```bash
uvicorn main:app --host 0.0.0.0 --port 8080 --reload
```

### Produção
```bash
uvicorn main:app --host 0.0.0.0 --port 8080
```

Acesse a documentação interativa em: `http://localhost:8080/docs`

## Variáveis de Ambiente

| Variável | Padrão | Descrição |
|---|---|---|
| `DATABASE_URL` | `sqlite:///./tasks.db` | URL de conexão com o banco de dados |

Exemplo PostgreSQL:
```bash
DATABASE_URL=postgresql://user:password@localhost/taskmanager
```

## Endpoints

| Método | Endpoint | Descrição | Corpo |
|---|---|---|---|
| GET | `/` | Health check | — |
| GET | `/tasks` | Listar todas as tarefas | — |
| GET | `/tasks/{task_id}` | Obter tarefa por ID | — |
| POST | `/tasks` | Criar nova tarefa | `TaskCreate` |
| PUT | `/tasks/{task_id}` | Atualizar tarefa | `TaskUpdate` |
| DELETE | `/tasks/{task_id}` | Excluir tarefa | — |

## Schemas

### TaskCreate
```json
{
  "title": "string (obrigatório)",
  "description": "string (opcional)",
  "priority": "low | medium | high (padrão: medium)",
  "due_date": "string ISO date (opcional)"
}
```

### TaskUpdate
Todos os campos são opcionais. Apenas os campos enviados são atualizados.

### Task (Response)
```json
{
  "id": "uuid",
  "title": "string",
  "description": "string | null",
  "status": "pending | in_progress | completed",
  "priority": "low | medium | high",
  "created_at": "ISO datetime string",
  "updated_at": "ISO datetime string | null",
  "due_date": "ISO date string | null"
}
```

## Modelo de Dados

```python
class TaskModel(Base):
    __tablename__ = "tasks"

    id          = Column(String, primary_key=True, index=True)
    title       = Column(String, nullable=False)
    description = Column(String, nullable=True)
    status      = Column(String, default="pending")
    priority    = Column(String, default="medium")
    created_at  = Column(String, nullable=False)
    updated_at  = Column(String, nullable=True)
    due_date    = Column(String, nullable=True)
```

## CORS

O backend permite requisições de `http://localhost:3000` (frontend em desenvolvimento).

## Notas

- O `id` é gerado automaticamente como UUID v4 na criação.
- O `status` padrão de novas tarefas é `pending`.
- O campo `updated_at` é atualizado automaticamente em operações PUT.
