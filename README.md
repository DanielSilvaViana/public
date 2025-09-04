# 🎮 Missões Gamer — Documentação Completa

Aplicação **full-stack** para gerenciar missões e objetivos de jogos.  
Frontend em **HTML/CSS/JavaScript**, backend em **Node.js/Express**, persistência em **SQLite**.

---

## 🔎 Visão Geral

Este projeto oferece uma **to-do list voltada para games**, permitindo cadastrar o que você quer jogar, acompanhar progresso e organizar prioridades.  

Funciona **localmente** sem depender de banco externo: tudo fica salvo em um arquivo SQLite (`data/gamer.db`).  

---

## 🚀 Funcionalidades

- **Cadastrar missões**
  - Jogo
  - Missão/objetivo
  - Plataforma
  - Status (`Na fila`, `Jogando`, `Concluído`)
  - Prioridade (1–5)

- **Listagem avançada**
  - Ordenação por **prioridade desc** + data
  - Filtros por texto, status e plataforma

- **Edição**
  - Alterar todos os campos

- **Gestão rápida**
  - Checkbox ✅ para marcar concluído
  - Botão 🗑️ para excluir

- **Resumo**
  - Totais por status
  - Totais por plataforma

---

## 📁 Estrutura do Projeto


---

## 🌐 API (Backend)

A API expõe endpoints REST que retornam/aceitam **JSON**.

### `GET /api/missions`
Lista missões.  
**Query params opcionais**:
- `q=texto` → busca em jogo/mission
- `status=backlog|playing|done`
- `platform=PC`

**Exemplo de resposta**:
```json
[
  {
    "id": 1,
    "game": "Resident Evil 4",
    "mission": "Zerar campanha",
    "platform": "PS5",
    "status": "playing",
    "priority": 5,
    "done": false,
    "created_at": "2025-09-04 23:05:00"
  }
]


---

## 🌐 API (Backend)

A API expõe endpoints REST que retornam/aceitam **JSON**.

### `GET /api/missions`
Lista missões.  
**Query params opcionais**:
- `q=texto` → busca em jogo/mission
- `status=backlog|playing|done`
- `platform=PC`

**Exemplo de resposta**:
```json
[
  {
    "id": 1,
    "game": "Resident Evil 4",
    "mission": "Zerar campanha",
    "platform": "PS5",
    "status": "playing",
    "priority": 5,
    "done": false,
    "created_at": "2025-09-04 23:05:00"
  }
]
POST /api/missions

Cria missão.
Body JSON:

{
  "game": "God of War Ragnarok",
  "mission": "Platina",
  "platform": "PS5",
  "status": "backlog",
  "priority": 4
}


Respostas:

201 Created com objeto criado

400 Bad Request se game ou mission faltarem

PATCH /api/missions/:id

Atualiza missão existente.
Body parcial:

{
  "status": "done",
  "priority": 3
}


Respostas:

200 OK com objeto atualizado

404 Not Found se não existir

DELETE /api/missions/:id

Remove missão.

204 No Content se sucesso

404 Not Found se não existir

GET /api/summary

Resumo geral e por plataforma.
Exemplo:

{
  "totals": {
    "total": 3,
    "backlog": 1,
    "playing": 1,
    "done": 1
  },
  "perPlatform": [
    {
      "platform": "PS5",
      "total": 2,
      "backlog": 1,
      "playing": 1,
      "done": 0
    },
    {
      "platform": "PC",
      "total": 1,
      "done": 1,
      "backlog": 0,
      "playing": 0
    }
  ]
}

🖥️ Frontend
index.html

Formulário para criar missão (jogo, missão, plataforma, status, prioridade).

Filtros (texto, status, plataforma).

Lista (<ul>) preenchida via JS.

Template (<template>) usado para clonar itens.

Seção de resumo.

app.js

Funções principais:

load() → carrega missões da API com filtros

renderItem() → cria HTML de cada missão

renderSummary() → mostra contagens da API /api/summary

Eventos:

form.submit → cria missão (POST)

checkbox.change → marca concluído (PATCH)

button.edit → abre prompts para editar

button.del → remove missão (DELETE)

filtros (input, select) → recarregam a lista

styles.css

Tema escuro inspirado em UI gamer

Layout responsivo (flex-wrap)

Badges:

Status:

backlog → cinza escuro

playing → azul

done → verde

Prioridade: P1..P5

Cards com borda, sombra suave e hover clean

Tipografia com system-ui (nativo do SO)

🗄️ Modelo de Dados (SQLite: missions)
Campo	Tipo	Descrição
id	INTEGER	PK autoincrement
game	TEXT	Nome do jogo
mission	TEXT	Objetivo/missão
platform	TEXT	Plataforma (opcional)
status	TEXT	backlog / playing / done
priority	INTEGER	1 a 5 (default: 3)
done	INTEGER	Legado (compatibilidade)
created_at	TEXT	Data/hora de criação
✅ Validações & Regras

game e mission → obrigatórios

status → só aceita backlog, playing, done (default = backlog)

priority → força intervalo [1–5]

done (boolean) aceito, mas convertido para status

⚙️ Execução
Scripts

npm run dev → inicia com nodemon (hot reload)

npm start → inicia com node

Arquivo .env

PORT=3000 → porta da API

DB_FILE=./data/gamer.db → caminho do banco SQLite

📸 Exemplo Visual (mockup)

Campo de entrada com jogo, missão, plataforma, status, prioridade

Lista de missões com checkbox ✅, botões ✏️ (editar) e 🗑️ (excluir)

Badges coloridas indicando status e prioridade

Caixa de resumo mostrando totais gerais e por plataforma

🧪 Exemplos de Teste via cURL
# criar missão
curl -X POST http://localhost:3000/api/missions \
  -H "Content-Type: application/json" \
  -d '{"game":"Elden Ring","mission":"Finalizar DLC","platform":"PC","status":"backlog","priority":5}'

# listar filtrando
curl "http://localhost:3000/api/missions?status=playing"

# marcar como concluído
curl -X PATCH http://localhost:3000/api/missions/1 \
  -H "Content-Type: application/json" \
  -d '{"status":"done"}'

# resumo
curl http://localhost:3000/api/summary

📊 Benefícios

Rápida implementação (Node + SQLite)

Não depende de serviços externos

Fácil de expandir (tags, usuários, lembretes)

Frontend leve e responsivo