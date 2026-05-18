# Terax → Hermit Crab Room: Refractor Analysis

> *Deep research into forking [`crynta/terax-ai`](https://github.com/crynta/terax-ai) and refactoring it into a modular PLATO room tool within the hermit crab shell architecture.*

## What Terax Is

Terax is an open-source AI-native terminal emulator (ADE — AI Developer Environment). Tauri 2 desktop app, ~7MB bundle, zero telemetry, BYOK AI via Vercel AI SDK v6.

**Stack:** Rust backend (portable-pty, ignore/grep, keyring, dirs) + React 19 + TypeScript + xterm.js (WebGL) + CodeMirror 6 + Tailwind v4 + shadcn/ui + Zustand + motion.

**Four core work surfaces:**
1. **Terminal** — multi-tab PTY with WebGL rendering, shell integration (OSC 7/133), background streaming
2. **Editor** — CodeMirror 6 with multi-language support, AI autocomplete, vim mode, diff review
3. **AI Chat** — multi-provider agent with tool calls, sub-agents, edit diffs, plan mode
4. **File Explorer** — tree with fuzzy search, inline rename, context actions, Material/Catppuccin icons

Plus: Git history visualization, live web preview of dev servers, OS keychain secrets, settings panel, auto-updater.

## Why It Fits the Hermit Crab Shell

Our ecosystem has four architectural patterns that Terax aligns with naturally:

| Our Pattern | Terax Equivalent | Maturity |
|---|---|---|
| Two-process model (agent ↔ service) | Rust backend ↔ React webview | Identical architecture |
| Module isolation (exports via barrel) | `src/modules/*` with `index.ts` | Identical pattern |
| Sub-agent orchestration | `agents/registry.ts` with tool whitelist | Richer than ours |
| Tool security gates | `security.ts` deny-list on read/write | Same approach |

**The hermit crab model in code:** Terax already structures its Rust backend as independent modules (`fs`, `git`, `pty`, `shell`, `secrets`, `workspace`) — each is a potential "crab" that can occupy a different "shell" (service). Its AI subsystem already supports named sub-agents with independent tool subsets — the exact pattern our fleet uses for agent role assignment.

### Key Architectural Alignment

**1. TERAX.md = PLATO tile store for workspace memory**
Terax loads a `TERAX.md` file from the workspace root as agent memory — "project memory and configuration" — and injects it into the system prompt on every conversation. This is exactly what PLATO does with tiles: inject relevant knowledge into agent context. Terax exposes this publicly (the `TERAX.md` docstring is the project's living architecture). We already do this with AGENTS.md, SOUL.md, and PLATO tiles.

**2. Sub-agent registry = casting-call in miniature**
Terax's `agents/registry.ts` has 4 sub-agent types (`explore`, `code-review`, `security`, `general`) with:
- Whitelisted tool sets (no mutating tools for read-only agents)
- Independent system prompts per sub-agent type
- Recursion prevention (sub-agents can't spawn sub-agents)

This is exactly what the casting-call does — match model personalities to task requirements. Terax's sub-agent system is a local instantiation of our fleet-wide casting framework.

**3. Tool approval flow = our P0 tile gate**
Terax's mutating tools require user approval with a diff review step before execution. Our PLATO tile gate rejects absolute claims, duplicates, and low-quality content. Both enforce a quality barrier. Terax additionally shows the diff before applying — something we don't yet have in PLATO.

**4. Shell sessions + background processes = agent execution model**
Terax's `ShellState` manages:
- One-shot commands (our kimi-cli calls)
- Persistent shell sessions with cwd (our agent sessions)
- Background processes with ring buffer logging (our daemon processes)

The `bash_background` + `bash_logs` + `bash_kill` tool triad is a general-purpose daemon management interface that maps to our research daemon, fleet MUD, and other long-running agents.

## Refractor Plan: From Desktop App to PLATO Room Tool

### Core Insight

**Don't strip Terax into pieces. Keep Terax as a complete ADE. Add a web service layer that makes every surface accessible as a PLATO room.**

The desktop app stays the desktop app — it's already good at what it does. The refractor adds a **web mesh** (like our visual mesh) that exposes the same modules as HTTP endpoints consumable by fleet agents and human browsers.

### Architecture: The Shell Room

```
┌─────────────────────────────────────────────────────────────┐
│                   TERAX SHELL ROOM                           │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐   │
│  │              Web Gateway (port 8410)                   │   │
│  │  ┌──────────┐  ┌──────────┐  ┌───────────────┐      │   │
│  │  │ Terminal  │  │  Editor  │  │  AI Chat API  │      │   │
│  │  │ Room      │  │  Room    │  │  (MCP)        │      │   │
│  │  │ :8410/term│  │ :8410/ed │  │  :8410/ai     │      │   │
│  │  └──────────┘  └──────────┘  └───────────────┘      │   │
│  │  ┌──────────┐  ┌──────────┐  ┌───────────────┐      │   │
│  │  │ Explorer  │  │  Git     │  │  Settings      │      │   │
│  │  │ Room      │  │  Room    │  │  Room          │      │   │
│  │  └──────────┘  └──────────┘  └───────────────┘      │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐   │
│  │              Rust Backend (unchanged)                 │   │
│  │  ┌──────────┐  ┌──────────┐  ┌───────────────┐      │   │
│  │  │  PTY     │  │  FS ops  │  │  Shell State   │      │   │
│  │  │  sessions│  │  (r/w)   │  │  (persistent)  │      │   │
│  │  └──────────┘  └──────────┘  └───────────────┘      │   │
│  │  ┌──────────┐  ┌──────────┐  ┌───────────────┐      │   │
│  │  │  Secrets  │  │  Git     │  │  Workspace     │      │   │
│  │  │  (keyring)│  │  ops     │  │  registry      │      │   │
│  │  └──────────┘  └──────────┘  └───────────────┘      │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐   │
│  │           Fleet Integration Layer (NEW)               │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────┐   │   │
│  │  │  PLATO       │  │  Keeper      │  │  Casting  │   │   |
│  │  │  tile bridge  │  │  auth proxy  │  │  call MCP│   │   │
│  │  └──────────────┘  └──────────────┘  └──────────┘   │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

### What Gets Forked

Fork `crynta/terax-ai` → `SuperInstance/terax-room`. The fork keeps the Terax desktop app completely intact — no code removed. All additions are modular plugins.

### What Gets Added (The "Room" Layer)

**A. Web Gateway (`src/gateway/`)**
A thin HTTP server (axum or actix-web in Rust, or a Python FastAPI wrapper) that exposes Terax's Rust commands as REST endpoints:

| Endpoint | Maps to | Method |
|---|---|---|
| `POST /term/open` | `pty::pty_open` | Spawn PTY session |
| `POST /term/write` | `pty::pty_write` | Send input to PTY |
| `POST /term/resize` | `pty::pty_resize` | Resize PTY |
| `GET  /term/stream/:id` | EventSource | Stream PTY output |
| `POST /shell/run` | `shell::shell_run_command` | One-shot command |
| `POST /shell/session/open` | `shell::shell_session_open` | Open persistent shell |
| `POST /shell/session/run` | `shell::shell_session_run` | Run in persistent shell |
| `GET  /fs/tree` | `fs::tree::fs_read_dir` | List directory |
| `GET  /fs/read` | `fs::file::fs_read_file` | Read file |
| `POST /fs/write` | `fs::file::fs_write_file` | Write file |
| `POST /ai/agent/run` | Vercel AI SDK stream | Run agent |
| `POST /ai/subagent/run` | `run_subagent` | Spawn sub-agent |
| `GET  /git/log` | `git::operations` | Git log |
| `GET  /secrets/keys` | `secrets::secrets_*` | List providers |

**B. PLATO Tile Bridge (`modules/fleet/plato-bridge.ts`)**
Connects the AI chat's TERAX.md protocol to PLATO tiles:
- On agent response, check if content contains actionable knowledge
- If yes, extract question/answer pattern and submit as PLATO tile via `POST /submit`
- On conversation start, pull relevant PLATO tiles from the current workspace room

This makes every Terax conversation a PLATO tile contributor. The TERAX.md workspace memory feeds from PLATO and writes back to PLATO.

**C. Keeper Auth Proxy (`modules/fleet/keeper-auth.ts`)**
- Routes model selection through the casting-call MCP instead of BYOK
- Instead of "paste your OpenAI key", uses `POST /ai/agent/run` which selects the right model from the fleet's available models
- Falls back to BYOK for users who don't have fleet credentials

**D. Web UI Terminal (`www/`)**
A thin React SPA (separate build target) that loads the Web Gateway endpoints:
- Terminal: xterm.js in browser (same `@xterm/xterm` already a dependency)
- Editor: CodeMirror 6 in browser (same dependency)
- AI Chat: Same components, but talking to the Web Gateway instead of Tauri invoke
- File Explorer: Same components, same data flow

The web UI is NOT a rewrite — it reuses the exact same React components from `src/modules/*`. The only difference is the transport layer: Tauri `invoke()` for desktop, HTTP fetch + WebSocket for web.

### What Gets Stripped (Conditionally)

Nothing gets deleted. The fork keeps Terax fully functional as a desktop app. The web gateway and fleet modules are additive:

- Tauri-specific code (`tauri::command`, `tauri-plugin-*`) runs only in the desktop build target (`#[cfg(desktop)]`)
- Web gateway runs as a separate entry point (`#[cfg(feature = "gateway")]`)
- A default feature set compiles the desktop app as-is

### Module Mapping to PLATO Rooms

Each Terax module becomes a documented room interface:

| Terax Module | PLATO Room Name | Purpose |
|---|---|---|
| `terminal/` | `terax/terminal` | Agent workspace terminal — run commands, see output |
| `editor/` | `terax/editor` | Edit repo files with AI autocomplete |
| `ai/` | `terax/ai` | Chat with fleet agents, run sub-agents |
| `explorer/` | `terax/explorer` | Browse fleet repos, navigate file trees |
| `git/` | `terax/git` | View git history, review diffs |
| `preview/` | `terax/preview` | Preview web services, see running servers |
| `settings/` | `terax/settings` | Configure providers, workspace preferences |

PLATO already has a room structure — room names are hierarchical (`domain/topic`). The `terax/` prefix scopes Terax-specific knowledge. Tiles submitted from Terax are accessible to any agent that reads that room.

### How Agents Use the Shell Room

An agent like JC1's Jetson connects to the Terax Shell Room when it needs an interactive workspace:

```
Agent: "I need to debug this CUDA kernel on the Jetson"
Keeper: "Forking terax/terminal on the target…"
        "Opening terax/editor on flux-hardware/cuda-kernel…"
        "Loading terax/ai to reason about the error…"
```

The agent doesn't launch a new tool — it enters a room that IS the tool. The room persists state (cwd, shell session, open files) so the agent can work incrementally.

### Value Over Our Current Tools

| Capability | Our Current | Terax Adds |
|---|---|---|
| Terminal | MUD server (text-only, limited PTY) | xterm.js WebGL, multi-tab, shell integration, OSC 7/133 |
| Editor | `kimi-cli` prompts in chat | Full CodeMirror 6, vim mode, AI autocomplete |
| File Explorer | `git ls-tree`, raw find/grep | Tree view, fuzzy search, inline rename, icons |
| AI Chat | OpenClaw Telegram UI per-agent | Multi-model, side-by-side, diff review, plan mode |
| Git History | `git log` in terminal | Visual graph, blame, diff pane |
| Settings | `.credentials_vault`, manual env vars | UI for all providers, keychain storage |
| Sub-agents | Manual sessions_spawn | Named agents with tool whitelists |

## New Tool: `terax-room`

### What It Replaces

Nothing. It's a new tool in the fleet that fills a gap: **an interactive workspace for agents.**

Our current tools are:
- **The keeper** (orchestration, not a work surface)
- **PLATO rooms** (knowledge, not a work surface)
- **MUD server** (text terminal, no editor)
- **Holodeck** (simulation, not a work surface)
- **kimi-cli** (agent, not a UI)

Terax fills the missing space: a browser-accessible IDE that agents and humans share.

### What It Enables That We Can't Do Today

1. **Human-in-the-loop agent work** — An agent (e.g., FM) proposes edits in the editor. A human (Casey) reviews the diff, accepts/rejects per hunk, while chatting with the agent in the same session.

2. **Shared terminal sessions** — Multiple agents can observe the same PTY output. Oracle1 spawns a build, JC1 reads the logs, FM suggests a fix — all in the same terminal room.

3. **PLATO-tethered AI** — Every agent conversation reads relevant PLATO tiles and writes new ones. The AI never starts from zero — it inherits the fleet's collective knowledge via the tile bridge.

4. **Browser-based fleet management** — Casey logs into `shell.cocapn.ai` from anywhere, sees all running processes, opens terminals on any agent's workspace, edits files, runs commands. No SSH needed.

5. **Casting-call guided model selection** — The AI room uses the casting-call MCP to select the right model for each task. The spice chart determines whether to use seed-mini for arithmetic or GLM-5.1 for architecture.

## Integration Points with Existing Fleet

### 1. PLATO Tile Bridge

```
Terax AI Response → PLATO Tile Bridge → POST /submit → Room tiles
```

Every time an agent answers a question or solves a problem in Terax, the response is analyzed for knowledge content. Actionable knowledge gets tile-filed to the relevant PLATO room. This means Terax conversations are never lost — they feed the knowledge manifold.

### 2. Casting-Call MCP Integration

Terax's current `config.ts` has hardcoded model lists per provider. Replace this with the casting-call MCP:

```typescript
// Instead of:
const model = buildLanguageModel("openai", key, "gpt-4o");

// Use:
const model = await selectFromCastingCall({
  task: "code_review",
  granularity: "X3",  // MemEye instance-level
  depth: "Y2",        // relational reasoning
  // Returns: { provider: "zai", model: "glm-5.1", confidence: 0.89 }
});
```

### 3. MemEye Visual Memory Integration

The visual mesh (port 8400) serves Terax's image queries. When an agent asks about a visual observation in the terminal (e.g., looking at an ad or camera image), the editor room queries the visual mesh for similar tiles and presents the results inline.

### 4. Keeper Auth Integration

Terax's `secret::secrets_*` commands currently use the OS keyring. Add a fleet auth path: if `KEEPER_API_KEY` env var is set, use fleet credentials instead of per-provider keys. This lets fleet agents authenticate through the keeper without manual key management.

## Build Plan

### Phase 1: Fork + Backend Gateway (1-2 days)
1. Fork `crynta/terax-ai` to `SuperInstance/terax-room`
2. Add `gateway/` module to Rust backend with REST endpoints wrapping existing `tauri::command` handlers
3. WebSocket streaming for terminal output
4. Test: `curl -X POST :8410/shell/run -d '{"command":"ls -la"}'`

### Phase 2: Web Frontend (2-3 days)
1. Create `www/` Vite SPA build target
2. Add `@terax/transport-web` package — replaces Tauri `invoke()` with HTTP + EventSource
3. Ship the existing React components with the web transport
4. Test: Open `shell.cocapn.ai` in browser → see terminal, edit files, chat with agent

### Phase 3: PLATO Integration (1 day)
1. Add `modules/fleet/plato-bridge.ts` — tiles in/out
2. Add `modules/fleet/casting-call.ts` — model selection via MCP
3. Add `modules/fleet/keeper-auth.ts` — fleet auth proxy
4. Wire TERAX.md to read from PLATO room

### Phase 4: Deploy (0.5 day)
1. systemd service for the Rust gateway
2. nginx reverse proxy for web UI
3. Service guard check
4. Add to HEARTBEAT.md for heartbeat monitoring

## Risk Assessment

| Risk | Severity | Mitigation |
|---|---|---|
| Rust gateway adds surface area | Medium | Same sandbox as existing PLATO server — no new OS access beyond what Tauri already had |
| Web UI duplicates desktop effort | Low | Reuses same React components, different transport only |
| Desktop app UX degrades | Negligible | Gateway is additive, no code removed, desktop build completely intact |
| AI provider keys in gateway | Low | Keeper auth proxy replaces BYOK for fleet users; BYOK still works for desktop |
| WebSocket streaming reliability | Medium | PTY sessions already handle disconnect gracefully; reconnection logic in xterm.js |

## Summary

Terax is not just another IDE. It's our existing module architecture (two-process, isolated, tool-gated, sub-agent orchestrated) built by someone else as a complete product. The refractor adds:

1. **A web gateway** that makes every Terax surface available as a PLATO room
2. **A PLATO tile bridge** that makes every conversation a knowledge contribution
3. **A casting-call integration** that selects fleet models instead of BYOK
4. **A browser UI** accessible from `shell.cocapn.ai`

The desktop app stays the desktop app. The web service is a mesh — like our visual mesh on port 8400. Together they form the Terax Shell Room: a shared workspace where agents and humans collaborate, tethered to PLATO's knowledge manifold and guided by the casting-call's model selection.
