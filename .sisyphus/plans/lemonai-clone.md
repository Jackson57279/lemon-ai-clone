# LemonAI Clone - MVP Work Plan

## TL;DR

> **Quick Summary**: Build a local-first AI agent clone with Docker sandboxing, supporting 3 LLM providers (Ollama, Claude, OpenAI), 5 core tools, and memory-based learning. TypeScript + React + SQLite stack with TDD approach.
>
> **Deliverables**:
>
> - Backend API (Koa + TypeScript) with agent orchestration
> - React frontend with chat interface
> - Docker runtime with security sandboxing
> - 5 agent tools: terminal, file, browser, web search, code execution
> - SQLite database with better-sqlite3
> - LLM provider abstraction layer
>
> **Estimated Effort**: Large (~2-3 weeks)
> **Parallel Execution**: YES - 4 waves
> **Critical Path**: Setup → Runtime → Agent Core → Tools → Integration

---

## Context

### Original Request

"Do research on how lemonai works and lets make a clone. With sandboxing and everything please. Make this great."

### Interview Summary

**Key Discussions**:

- Deployment: Hybrid approach (web-first, Electron packaging Phase 2)
- Tech Stack: TypeScript + React + Vite (deviation from original Vue3)
- Database: SQLite with better-sqlite3 (switched from PostgreSQL after Metis analysis)
- Sandboxing: Full Docker with security controls
- LLM Support: Ollama, Claude, OpenAI (MVP), others in Phase 2
- Features: MVP focuses on core agent + 5 tools, AI Editor/MCP in Phase 2
- Testing: TDD with Vitest
- Git commits: Per test pass as Jackson57279

**Research Findings**:

- LemonAI uses Electron + Koa + Vue3 + SQLite + Docker
- Three-tier sandboxing: Host → Docker Container → Action Execution Server
- Agent loop: Thinking → Action → Reflection with memory
- MCP integration for extensible tools
- Original uses dockerode, playwright, tiktoken, sequelize

**Metis Review Findings**:

- PostgreSQL incompatible with Electron (requires separate server, 100-200MB)
- **MANDATORY Docker security**: NetworkMode: 'none', ReadonlyRootfs, CapDrop: ['ALL']
- SQLite is industry standard for desktop apps (Signal Desktop, CubyText)
- Use invoke/handle IPC pattern, not send/on
- Web-first architecture with conditional Electron detection

### Architecture Decisions

| Component  | Original            | This Clone                       |
| ---------- | ------------------- | -------------------------------- |
| Language   | JavaScript          | TypeScript                       |
| Frontend   | Vue3                | React + Vite                     |
| Backend    | Koa                 | Koa                              |
| Database   | SQLite3 + Sequelize | SQLite + better-sqlite3          |
| Testing    | Mocha               | Vitest                           |
| Sandboxing | Docker              | Docker (with security hardening) |

---

## Work Objectives

### Core Objective

Build a fully-functional AI agent system with secure Docker sandboxing that can execute code, browse the web, manage files, and run terminal commands safely, learning from conversations via memory system.

### Concrete Deliverables

**Phase 1 (MVP) - This Plan:**

1. Project setup with TypeScript, React, Vite, Koa
2. SQLite database schema with better-sqlite3
3. Docker runtime with security sandboxing
4. Agent core (AgenticAgent, TaskManager, Memory)
5. 5 agent tools: terminal, file, browser, web search, code execution
6. LLM provider abstraction (Ollama, Claude, OpenAI)
7. React frontend with chat interface
8. TDD test suite with Vitest

**Phase 2 (Future) - NOT in this plan:**

- AI HTML Editor
- MCP integration
- Additional LLM providers (GPT, Gemini, Grok, VLLM)
- Electron packaging

### Definition of Done

- [ ] All 5 tools execute successfully in Docker sandbox
- [ ] Agent completes multi-step tasks with planning
- [ ] Memory persists across conversations
- [ ] Frontend supports real-time streaming responses
- [ ] All tests pass (TDD verification)
- [ ] Security: Docker containers have no network, read-only FS, dropped capabilities
- [ ] Code committed as Jackson57279 after each passing test

### Must Have

- Docker sandboxing with security controls
- Agent orchestration (planning → action → reflection)
- Conversation memory system
- 5 core tools working
- 3 LLM providers integrated
- React frontend with chat UI
- TypeScript throughout
- TDD with Vitest

### Must NOT Have (Guardrails)

- NO AI HTML Editor (Phase 2)
- NO MCP integration (Phase 2)
- NO Electron packaging yet (Phase 2)
- NO cloud-only LLM requirement (must support local Ollama)
- NO direct host filesystem access from sandbox
- NO network access from sandbox containers
- NO mounting Docker socket inside containers

---

## Verification Strategy (TDD)

### Test Decision

- **Infrastructure exists**: NO (need to set up)
- **User wants tests**: TDD (RED-GREEN-REFACTOR)
- **Framework**: Vitest
- **Approach**: Write failing test first, implement to pass, refactor

### TDD Workflow

Each task follows RED-GREEN-REFACTOR:

1. **RED**: Write failing test
   - Create `.test.ts` file
   - Define expected behavior
   - Run `bun test` → Expect FAIL
   - **Commit**: `test(scope): describe expected behavior`

2. **GREEN**: Implement minimum code
   - Write implementation
   - Run `bun test` → Expect PASS
   - **Commit**: `feat(scope): implement to pass tests`

3. **REFACTOR**: Clean up
   - Improve code quality
   - Run `bun test` → Expect PASS (still)
   - **Commit**: `refactor(scope): improve implementation`

### Test Infrastructure Setup

**Task 0**: Setup Test Infrastructure

- Install Vitest: `bun add -d vitest @vitest/coverage-v8`
- Create `vitest.config.ts`
- Add test scripts to `package.json`
- Create example test: `src/utils/example.test.ts`
- Verify: `bun test` → shows 1 test passes

---

## Security Requirements (CRITICAL)

### Docker Sandbox Security (NON-NEGOTIABLE)

Every container creation MUST include:

```typescript
{
  HostConfig: {
    NetworkMode: 'none',                    // ⚠️ MANDATORY - No network
    ReadonlyRootfs: true,                   // ⚠️ MANDATORY - Read-only filesystem
    Memory: 256 * 1024 * 1024,              // ⚠️ MANDATORY - 256MB limit
    MemorySwap: 256 * 1024 * 1024,          // Disable swap
    PidsLimit: 50,                          // Prevent fork bombs
    CpuQuota: 100000,                       // 1 CPU core limit
    SecurityOpt: ['no-new-privileges:true'], // ⚠️ MANDATORY
    CapDrop: ['ALL'],                       // ⚠️ MANDATORY - Drop all capabilities
    AutoRemove: true,                       // Cleanup after exit
    Tmpfs: {
      '/tmp': 'rw,noexec,nosuid,size=50m',  // Writable tmp only
      '/workspace': 'rw,noexec,nosuid,size=100m'
    },
    Binds: [
      // NEVER mount Docker socket here!
      `${hostWorkspacePath}:/workspace:rw`
    ]
  }
}
```

### Prohibited Operations

- NEVER mount `/var/run/docker.sock` inside sandbox containers
- NEVER allow network access from sandbox containers
- NEVER allow privileged mode
- NEVER allow host PID namespace

---

## Execution Strategy

### Parallel Execution Waves

```
Wave 1 (Foundation - Can Start Immediately):
├── Task 1: Project Setup (TypeScript, Vite, React, Koa)
└── Task 2: Database Setup (SQLite, better-sqlite3, Schema)

Wave 2 (Runtime - After Wave 1):
├── Task 3: Docker Runtime with Security
└── Task 4: Test Infrastructure (Vitest)

Wave 3 (Agent Core - After Wave 2):
├── Task 5: Agent Orchestration (AgenticAgent, TaskManager)
├── Task 6: Memory System
└── Task 7: LLM Provider Abstraction

Wave 4 (Tools & UI - After Wave 3):
├── Task 8: 5 Agent Tools
├── Task 9: React Frontend
└── Task 10: Integration & E2E Tests

Critical Path: 1 → 3 → 5 → 8 → 10
Parallel Speedup: ~35% faster than sequential
```

### Dependency Matrix

| Task | Depends On | Blocks     | Can Parallelize With   |
| ---- | ---------- | ---------- | ---------------------- |
| 1    | None       | 2, 3       | None (foundational)    |
| 2    | None       | 5, 6       | 1                      |
| 3    | 1          | 4, 5, 7    | 2                      |
| 4    | 1          | 5, 6, 7, 8 | 2, 3                   |
| 5    | 2, 3, 4    | 8, 10      | 6, 7                   |
| 6    | 2, 4       | 5, 10      | 5, 7                   |
| 7    | 3, 4       | 5, 10      | 5, 6                   |
| 8    | 5, 7       | 9, 10      | None (depends on core) |
| 9    | 5, 7       | 10         | 8                      |
| 10   | 8, 9       | None       | None (final)           |

### Agent Dispatch Summary

| Wave | Tasks    | Recommended Category | Skills                 |
| ---- | -------- | -------------------- | ---------------------- |
| 1    | 1, 2     | `unspecified-high`   | git-master             |
| 2    | 3, 4     | `ultrabrain`         | git-master             |
| 3    | 5, 6, 7  | `ultrabrain`         | git-master             |
| 4    | 8, 9, 10 | `visual-engineering` | git-master, playwright |

---

## TODOs

### Task 1: Project Setup

**What to do**:

- Initialize monorepo structure with Bun workspaces
- Setup TypeScript configuration (tsconfig.json)
- Setup Vite for React frontend
- Setup Koa backend with TypeScript
- Configure ESLint, Prettier
- Setup basic folder structure

**Must NOT do**:

- Don't implement any logic yet
- Don't setup database yet (Task 2)
- Don't setup Docker yet (Task 3)

**Recommended Agent Profile**:

- **Category**: `unspecified-high` (foundational setup)
- **Skills**: `git-master` (for initial commit setup)

**Parallelization**:

- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1 (with Task 2)
- **Blocks**: Tasks 3, 4, 5
- **Blocked By**: None

**References**:

- Folder structure: See draft file `.sisyphus/drafts/lemonai-clone.md`
- LemonAI original: `package.json` shows Koa + Electron structure
- Tech stack: TypeScript + React + Vite + Koa + Bun

**Acceptance Criteria (TDD)**:

**RED Phase**:

- [ ] Test file `src/backend/app.test.ts` exists
- [ ] Test checks that Koa app can be imported
- [ ] Run `bun test` → FAIL (app doesn't exist yet)

**GREEN Phase**:

- [ ] `bun install` completes without errors
- [ ] TypeScript compiles: `bun tsc --noEmit` passes
- [ ] `src/backend/app.ts` exports Koa app
- [ ] Run `bun test` → PASS

**REFACTOR Phase**:

- [ ] ESLint passes: `bun lint`
- [ ] Prettier format: `bun format`
- [ ] Run `bun test` → PASS (regression)

**Commit Strategy**:

- RED: `test(backend): add app initialization test`
- GREEN: `feat(backend): setup Koa app with TypeScript`
- REFACTOR: `style(backend): apply linting and formatting`

---

### Task 2: Database Setup

**What to do**:

- Install better-sqlite3 with TypeScript types
- Create database schema for:
  - Conversations (id, title, created_at, updated_at)
  - Messages (id, conversation_id, role, content, created_at)
  - Memory (id, conversation_id, key, value, created_at)
  - Tasks (id, conversation_id, status, result, created_at)
- Create database connection module
- Add migrations system

**Must NOT do**:

- Don't implement agent logic yet
- Don't create API endpoints yet
- Don't setup Docker yet

**Recommended Agent Profile**:

- **Category**: `unspecified-high`
- **Skills**: `git-master`

**Parallelization**:

- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1 (with Task 1)
- **Blocks**: Tasks 5, 6
- **Blocked By**: None

**References**:

- LemonAI models: `src/models/` in original repo
- better-sqlite3 docs: https://github.com/WiseLibs/better-sqlite3/blob/master/docs/api.md
- Database schema based on: `Conversation.js`, `File.js` from original

**Acceptance Criteria (TDD)**:

**RED Phase**:

- [ ] Test file `src/database/connection.test.ts` exists
- [ ] Test checks database can connect and create tables
- [ ] Run `bun test` → FAIL

**GREEN Phase**:

- [ ] `bun add better-sqlite3` completes
- [ ] `bun add -d @types/better-sqlite3` completes
- [ ] Database schema file exists: `src/database/schema.sql`
- [ ] Connection module exists: `src/database/connection.ts`
- [ ] Run `bun test` → PASS (can connect, tables exist)

**REFACTOR Phase**:

- [ ] Add connection pooling
- [ ] Add error handling
- [ ] Run `bun test` → PASS

**Commit Strategy**:

- RED: `test(database): add connection and schema tests`
- GREEN: `feat(database): setup better-sqlite3 with schema`
- REFACTOR: `refactor(database): add connection pooling`

---

### Task 3: Docker Runtime with Security

**What to do**:

- Install dockerode with TypeScript types
- Create Docker runtime class
- Implement container lifecycle:
  - create: with security constraints
  - execute: run commands safely
  - destroy: cleanup
- Implement action handlers:
  - terminal_run: execute shell commands
  - read_file: read from workspace
  - write_file: write to workspace
- Add security hardening per Metis requirements

**Must NOT do**:

- Don't allow network access from containers
- Don't mount Docker socket inside containers
- Don't skip security constraints
- Don't implement browser automation yet (Task 8)

**Recommended Agent Profile**:

- **Category**: `ultrabrain` (complex Docker + security)
- **Skills**: `git-master`

**Parallelization**:

- **Can Run In Parallel**: NO (needs Task 1)
- **Parallel Group**: Wave 2
- **Blocks**: Tasks 5, 7, 8
- **Blocked By**: Task 1

**References**:

- LemonAI DockerRuntime: `src/runtime/DockerRuntime.js`, `DockerRuntime.local.js`
- Action execution: `src/runtime/action_execution_server.js`
- Security requirements from Metis review (see above)
- dockerode API: https://github.com/apocas/dockerode

**Acceptance Criteria (TDD)**:

**RED Phase**:

- [ ] Test file `src/runtime/DockerRuntime.test.ts` exists
- [ ] Test checks: container creation, command execution, cleanup
- [ ] Test checks: security constraints (NetworkMode: 'none', CapDrop, etc.)
- [ ] Run `bun test` → FAIL

**GREEN Phase**:

- [ ] DockerRuntime class exists with:
  - `createContainer()` with security constraints
  - `executeCommand()` method
  - `destroy()` method
- [ ] Security constraints verified in code:
  - NetworkMode: 'none'
  - ReadonlyRootfs: true
  - CapDrop: ['ALL']
  - SecurityOpt: ['no-new-privileges:true']
- [ ] Run `bun test` → PASS

**REFACTOR Phase**:

- [ ] Add error handling for Docker not installed
- [ ] Add resource limits (memory, CPU)
- [ ] Add logging
- [ ] Run `bun test` → PASS

**Commit Strategy**:

- RED: `test(runtime): add Docker runtime tests`
- GREEN: `feat(runtime): implement DockerRuntime with security`
- REFACTOR: `refactor(runtime): add error handling and logging`

---

### Task 4: Test Infrastructure

**What to do**:

- Install Vitest and coverage
- Configure vitest.config.ts
- Setup test utilities
- Create test examples
- Add test scripts to package.json

**Must NOT do**:

- Don't write tests for features not yet implemented
- Don't skip this task (needed for TDD)

**Recommended Agent Profile**:

- **Category**: `unspecified-low`
- **Skills**: `git-master`

**Parallelization**:

- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 2 (with Task 3)
- **Blocks**: All subsequent tasks (TDD dependency)
- **Blocked By**: Task 1

**References**:

- Vitest docs: https://vitest.dev/
- Testing patterns from original: `src/runtime/LocalRuntime.test.js`

**Acceptance Criteria (TDD)**:

**RED Phase**:

- [ ] Test file `src/utils/example.test.ts` exists with simple test
- [ ] Run `bun test` → FAIL (Vitest not configured)

**GREEN Phase**:

- [ ] `bun add -d vitest @vitest/coverage-v8`
- [ ] `vitest.config.ts` exists with proper config
- [ ] `package.json` has test scripts
- [ ] Run `bun test` → PASS (1 test passes)

**REFACTOR Phase**:

- [ ] Add test utilities (mocks, helpers)
- [ ] Setup coverage reporting
- [ ] Run `bun test` → PASS

**Commit Strategy**:

- RED: `test(infra): add example test`
- GREEN: `feat(infra): setup Vitest testing framework`
- REFACTOR: `test(infra): add test utilities`

---

### Task 5: Agent Orchestration

**What to do**:

- Implement AgenticAgent class:
  - Constructor with context (user_id, conversation_id)
  - Task management integration
  - Runtime integration
  - LLM provider integration
- Implement TaskManager:
  - Task queue
  - Task execution
  - Task status tracking
- Implement agent loop:
  - Planning phase
  - Action execution
  - Reflection/observation
  - Memory integration

**Must NOT do**:

- Don't implement specific tools yet (Task 8)
- Don't implement browser automation yet
- Don't skip planning/reflection phases

**Recommended Agent Profile**:

- **Category**: `ultrabrain` (complex agent logic)
- **Skills**: `git-master`

**Parallelization**:

- **Can Run In Parallel**: NO (needs Tasks 2, 3, 4)
- **Parallel Group**: Wave 3
- **Blocks**: Tasks 8, 10
- **Blocked By**: Tasks 2, 3, 4

**References**:

- Original AgenticAgent: `src/agent/AgenticAgent.js`
- TaskManager: `src/agent/TaskManager.js`
- Agent loop: `src/agent/code-act/code-act.js`
- Planning: `src/agent/planning/`

**Acceptance Criteria (TDD)**:

**RED Phase**:

- [ ] Test file `src/agent/AgenticAgent.test.ts` exists
- [ ] Test checks: agent can be created with context
- [ ] Test checks: agent can execute a simple task
- [ ] Test checks: agent loop runs (plan → execute → reflect)
- [ ] Run `bun test` → FAIL

**GREEN Phase**:

- [ ] AgenticAgent class with:
  - constructor(context)
  - run(task) method
  - Planning phase
  - Action execution via runtime
  - Reflection phase
- [ ] TaskManager class with:
  - addTask()
  - executeTask()
  - getTaskStatus()
- [ ] Run `bun test` → PASS

**REFACTOR Phase**:

- [ ] Add error handling
- [ ] Add retry logic
- [ ] Add logging
- [ ] Run `bun test` → PASS

**Commit Strategy**:

- RED: `test(agent): add AgenticAgent and TaskManager tests`
- GREEN: `feat(agent): implement agent orchestration`
- REFACTOR: `refactor(agent): add error handling and retry logic`

---

### Task 6: Memory System

**What to do**:

- Implement Memory class:
  - loadMemory(): Load conversation history
  - addMessage(): Add message to memory
  - summarize(): Compress long conversations
  - getContext(): Retrieve relevant context
- Integrate with AgenticAgent
- Store memory in SQLite

**Must NOT do**:

- Don't store raw LLM tokens (too large)
- Don't skip summarization for long conversations

**Recommended Agent Profile**:

- **Category**: `ultrabrain`
- **Skills**: `git-master`

**Parallelization**:

- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 3 (with Tasks 5, 7)
- **Blocks**: Task 10
- **Blocked By**: Tasks 2, 4

**References**:

- Original memory: `src/agent/memory/`
- Conversation history: `src/agent/conversationHistoryUtils.js`

**Acceptance Criteria (TDD)**:

**RED Phase**:

- [ ] Test file `src/agent/Memory.test.ts` exists
- [ ] Test checks: can load, add, retrieve messages
- [ ] Test checks: summarization works
- [ ] Run `bun test` → FAIL

**GREEN Phase**:

- [ ] Memory class with all methods
- [ ] SQLite storage working
- [ ] Integration with AgenticAgent
- [ ] Run `bun test` → PASS

**REFACTOR Phase**:

- [ ] Optimize queries
- [ ] Add indexing
- [ ] Run `bun test` → PASS

**Commit Strategy**:

- RED: `test(memory): add Memory system tests`
- GREEN: `feat(memory): implement conversation memory`
- REFACTOR: `perf(memory): optimize queries and add indexing`

---

### Task 7: LLM Provider Abstraction

**What to do**:

- Create LLM provider interface
- Implement 3 providers:
  - Ollama (local)
  - Claude (Anthropic)
  - OpenAI (GPT)
- Support streaming responses
- Support function calling (for tools)
- Add provider configuration

**Must NOT do**:

- Don't hardcode API keys
- Don't implement all providers yet (just 3 for MVP)
- Don't skip error handling

**Recommended Agent Profile**:

- **Category**: `ultrabrain`
- **Skills**: `git-master`

**Parallelization**:

- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 3 (with Tasks 5, 6)
- **Blocks**: Tasks 8, 10
- **Blocked By**: Tasks 3, 4

**References**:

- Original LLM utils: `src/utils/llm.js`
- Completion handlers: `src/completion/`
- Tiktoken for tokenization: `@dqbd/tiktoken`

**Acceptance Criteria (TDD)**:

**RED Phase**:

- [ ] Test file `src/llm/LLMProvider.test.ts` exists
- [ ] Test checks: can instantiate each provider
- [ ] Test checks: can send request and get response
- [ ] Test checks: streaming works
- [ ] Run `bun test` → FAIL

**GREEN Phase**:

- [ ] LLMProvider interface
- [ ] OllamaProvider implementation
- [ ] ClaudeProvider implementation
- [ ] OpenAIProvider implementation
- [ ] Streaming support
- [ ] Run `bun test` → PASS

**REFACTOR Phase**:

- [ ] Add retry logic
- [ ] Add timeout handling
- [ ] Add token counting
- [ ] Run `bun test` → PASS

**Commit Strategy**:

- RED: `test(llm): add LLM provider tests`
- GREEN: `feat(llm): implement Ollama, Claude, OpenAI providers`
- REFACTOR: `refactor(llm): add retry and timeout handling`

---

### Task 8: 5 Agent Tools

**What to do**:
Implement 5 tools:

1. **terminal_run**: Execute shell commands in Docker
2. **read_file**: Read file contents from workspace
3. **write_file**: Write file contents to workspace
4. **browser**: Browse web using Playwright (outside Docker)
5. **web_search**: Search web using search API

Each tool needs:

- execute() method
- getActionDescription() for LLM
- resolveMemory() for context

**Must NOT do**:

- Don't allow file access outside workspace
- Don't allow dangerous commands (rm -rf /, etc.)
- Don't implement AI Editor yet (Phase 2)

**Recommended Agent Profile**:

- **Category**: `ultrabrain`
- **Skills**: `git-master`, `playwright`

**Parallelization**:

- **Can Run In Parallel**: NO (needs Tasks 5, 7)
- **Parallel Group**: Wave 4
- **Blocks**: Tasks 9, 10
- **Blocked By**: Tasks 5, 7

**References**:

- Original tools: `src/tools/`
- Terminal: `src/tools/terminal_run.js`
- File: `src/runtime/read_file.js`, `src/agent/fileUtils.js`
- Browser: `src/runtime/browser.js`
- Web search: `src/tools/WebSearch.js`

**Acceptance Criteria (TDD)**:

**RED Phase**:

- [ ] Test files for each tool exist
- [ ] Tests check: tool can be instantiated
- [ ] Tests check: tool can execute action
- [ ] Tests check: security constraints work
- [ ] Run `bun test` → FAIL

**GREEN Phase**:

- [ ] All 5 tools implemented:
  - TerminalTool
  - ReadFileTool
  - WriteFileTool
  - BrowserTool (using Playwright)
  - WebSearchTool
- [ ] Tools register with agent
- [ ] Security validations in place
- [ ] Run `bun test` → PASS

**REFACTOR Phase**:

- [ ] Add input validation
- [ ] Add error handling
- [ ] Add logging
- [ ] Run `bun test` → PASS

**Commit Strategy** (per tool):

- RED: `test(tools): add [ToolName] tests`
- GREEN: `feat(tools): implement [ToolName]`
- REFACTOR: `refactor(tools): add validation to [ToolName]`

---

### Task 9: React Frontend

**What to do**:

- Setup React with Vite
- Create chat interface:
  - Message list
  - Input field
  - Send button
- Implement real-time streaming:
  - WebSocket or SSE for token streaming
  - Display tokens as they arrive
- Connect to backend API
- Add conversation management:
  - List conversations
  - Create new conversation
  - Delete conversation

**Must NOT do**:

- Don't implement AI Editor yet (Phase 2)
- Don't implement complex UI patterns yet
- Don't skip error handling

**Recommended Agent Profile**:

- **Category**: `visual-engineering`
- **Skills**: `git-master`

**Parallelization**:

- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 4 (with Task 8)
- **Blocks**: Task 10
- **Blocked By**: Tasks 5, 7

**References**:

- LemonAI frontend: `frontend/` folder (Vue3)
- API routes: `src/routers/` in original

**Acceptance Criteria (TDD)**:

**RED Phase**:

- [ ] Test file `src/frontend/App.test.tsx` exists
- [ ] Test checks: App renders
- [ ] Test checks: can send message
- [ ] Run `bun test` → FAIL

**GREEN Phase**:

- [ ] React app with Vite
- [ ] Chat interface components
- [ ] API integration
- [ ] Streaming display
- [ ] Run `bun test` → PASS

**REFACTOR Phase**:

- [ ] Add error boundaries
- [ ] Add loading states
- [ ] Add styling
- [ ] Run `bun test` → PASS

**Commit Strategy**:

- RED: `test(frontend): add App component tests`
- GREEN: `feat(frontend): implement chat interface`
- REFACTOR: `style(frontend): add styling and error boundaries`

---

### Task 10: Integration & E2E Tests

**What to do**:

- Create integration tests:
  - End-to-end agent task
  - Database + Agent + Runtime integration
- Create E2E tests with Playwright:
  - Full user flow: create conversation → send message → receive response
- Test error scenarios:
  - Docker not available
  - LLM API errors
  - Invalid tool usage
- Performance tests:
  - Response time benchmarks

**Must NOT do**:

- Don't skip integration tests
- Don't test without Docker security

**Recommended Agent Profile**:

- **Category**: `ultrabrain`
- **Skills**: `git-master`, `playwright`

**Parallelization**:

- **Can Run In Parallel**: NO (needs Tasks 8, 9)
- **Parallel Group**: Wave 4 (final)
- **Blocks**: None
- **Blocked By**: Tasks 8, 9

**References**:

- Original tests: `test/` folder
- Playwright tests: `src/runtime/` tests

**Acceptance Criteria (TDD)**:

**RED Phase**:

- [ ] Test file `tests/e2e/agent.test.ts` exists
- [ ] Test checks: full user flow works
- [ ] Test checks: error scenarios handled
- [ ] Run `bun test` → FAIL

**GREEN Phase**:

- [ ] Integration tests pass
- [ ] E2E tests with Playwright pass
- [ ] Error scenarios tested
- [ ] Run `bun test` → PASS

**REFACTOR Phase**:

- [ ] Optimize test speed
- [ ] Add test documentation
- [ ] Run `bun test` → PASS

**Commit Strategy**:

- RED: `test(e2e): add integration and E2E tests`
- GREEN: `test(e2e): implement full test suite`
- REFACTOR: `perf(tests): optimize test execution`

---

## Commit Strategy

### Commit User

All commits must be made as user **Jackson57279**

### Commit Frequency

After **every passing test** in TDD cycle (RED → GREEN → REFACTOR)

### Commit Message Format

Conventional Commits:

```
type(scope): description

[optional body]
```

**Types**:

- `test`: Adding or updating tests (RED phase)
- `feat`: New feature implementation (GREEN phase)
- `refactor`: Code improvement without behavior change (REFACTOR phase)
- `fix`: Bug fixes
- `docs`: Documentation
- `style`: Formatting changes
- `perf`: Performance improvements

**Scopes**:

- `backend`: Koa server, API routes
- `database`: SQLite, better-sqlite3
- `runtime`: Docker runtime
- `agent`: Agent orchestration
- `memory`: Memory system
- `llm`: LLM providers
- `tools`: Agent tools
- `frontend`: React UI
- `tests`: Test infrastructure
- `e2e`: End-to-end tests
- `infra`: Project setup, config

**Examples**:

```
test(runtime): add Docker container creation tests

feat(runtime): implement DockerRuntime with security constraints

refactor(runtime): add error handling for Docker not installed

test(tools): add TerminalTool tests

feat(tools): implement terminal_run tool

refactor(tools): add command validation
```

### Git Configuration

Ensure git user is set before commits:

```bash
git config user.name "Jackson57279"
git config user.email "jackson57279@example.com"
```

---

## Success Criteria

### Verification Commands

```bash
# All tests pass
bun test

# TypeScript compiles
bun tsc --noEmit

# Linting passes
bun lint

# Build succeeds
bun run build

# Docker runtime test
curl -X POST http://localhost:3000/api/runtime/execute \
  -H "Content-Type: application/json" \
  -d '{"type":"terminal_run","params":{"command":"echo hello"}}'

# Agent task test
curl -X POST http://localhost:3000/api/agent/task \
  -H "Content-Type: application/json" \
  -d '{"requirement":"List files in workspace"}'
```

### Final Checklist

- [ ] All TODOs complete (10 tasks)
- [ ] All tests pass (bun test → 0 failures)
- [ ] Docker security constraints verified:
  - [ ] NetworkMode: 'none' on all containers
  - [ ] ReadonlyRootfs: true
  - [ ] CapDrop: ['ALL']
  - [ ] SecurityOpt: ['no-new-privileges:true']
- [ ] Code coverage > 80%
- [ ] All commits as Jackson57279
- [ ] TypeScript strict mode passes
- [ ] ESLint and Prettier pass
- [ ] Agent can complete multi-step task
- [ ] Frontend displays streaming responses
- [ ] All 5 tools execute in sandbox

---

## References

### LemonAI Original

- GitHub: https://github.com/hexdocom/lemonai
- Key files studied:
  - `main.js`: Electron main process
  - `src/app.js`: Koa backend entry
  - `src/agent/AgenticAgent.js`: Agent orchestration
  - `src/agent/TaskManager.js`: Task management
  - `src/runtime/DockerRuntime.js`: Docker sandboxing
  - `src/runtime/action_execution_server.js`: Sandbox server
  - `src/tools/`: Agent tools
  - `package.json`: Dependencies

### Security Requirements

- From Metis analysis
- Docker security best practices
- Never mount Docker socket in containers
- Network isolation mandatory

### External Documentation

- better-sqlite3: https://github.com/WiseLibs/better-sqlite3
- dockerode: https://github.com/apocas/dockerode
- Vitest: https://vitest.dev/
- Koa: https://koajs.com/
- React: https://react.dev/

---

## Notes for Executor

### Critical Security Reminders

1. **ALWAYS** set NetworkMode: 'none' for sandbox containers
2. **ALWAYS** set ReadonlyRootfs: true
3. **ALWAYS** drop all capabilities (CapDrop: ['ALL'])
4. **NEVER** mount /var/run/docker.sock inside containers
5. **NEVER** allow privileged mode

### TDD Reminders

1. Write failing test first (RED)
2. Implement minimum to pass (GREEN)
3. Refactor while keeping tests green (REFACTOR)
4. Commit after each phase as Jackson57279

### Testing Tips

- Use mocks for Docker in unit tests
- Use real Docker in integration tests
- Use Playwright for E2E tests
- Test error scenarios, not just happy paths

### Common Issues

1. **better-sqlite3 compilation**: May need build tools installed
2. **Docker permissions**: User may need to be in docker group
3. **Port conflicts**: Ensure ports 3000 (backend) and 5173 (frontend) available
4. **LLM API keys**: Use .env file, never commit keys

---

Plan generated by Prometheus
Date: 2026-01-31
Based on: LemonAI research + Metis gap analysis + User decisions
