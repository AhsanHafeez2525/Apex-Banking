# Project Agents & Skills Registry

This document lists the specialized AI personas (agents) and capability packages (skills) installed in this repository for Antigravity, Claude Code, Cursor, and other AI coding assistants.

---

## 1. Installed Agents (Engineering Leadership & Specialists)

These agents provide specialized system personas, domain focus, and operational guardrails across the project lifecycle.

| Agent | Role / Domain | Installation Location | Source Link |
|---|---|---|---|
| **cto** | Chief Technology Officer & Strategic Advisor | `.agents/agents/cto.md` | [GitHub: alirezarezvani/claude-skills (cto-advisor)](https://github.com/alirezarezvani/claude-skills/blob/main/c-level-advisor/skills/cto-advisor/SKILL.md) |
| **senior-architect** | High-Level System Architecture & ADR Governance | `.agents/agents/senior-architect.md` | [GitHub: alirezarezvani/claude-skills (senior-architect)](https://github.com/alirezarezvani/claude-skills/blob/main/engineering-team/skills/senior-architect/SKILL.md) |
| **senior-backend** | NestJS Monolith, Drizzle ORM & Double-Entry Ledger | `.agents/agents/senior-backend.md` | [GitHub: alirezarezvani/claude-skills (senior-backend)](https://github.com/alirezarezvani/claude-skills/blob/main/engineering-team/skills/senior-backend/SKILL.md) |
| **senior-qa** | Test Automation Architect, Testcontainers & Maestro | `.agents/agents/senior-qa.md` | [GitHub: alirezarezvani/claude-skills (senior-qa)](https://github.com/alirezarezvani/claude-skills/blob/main/engineering-team/skills/senior-qa/SKILL.md) |
| **senior-devops** | Cloud IaC (Terraform), CI/CD & Observability | `.agents/agents/senior-devops.md` | [GitHub: alirezarezvani/claude-skills (senior-devops)](https://github.com/alirezarezvani/claude-skills/blob/main/engineering-team/skills/senior-devops/SKILL.md) |

---

## 2. Installed Skills (from skills.sh & GitHub)

Skills provide procedural runbooks, design guidelines, and framework best practices loaded on demand by agents.

| Skill | Description | Installation Location | Source & Registry Links |
|---|---|---|---|
| **expo-design-system** | Design tokens, component contracts & native-slop prevention | `.agents/skills/expo-design-system/SKILL.md` | [skills.sh/expo/skills/expo-design-system](https://skills.sh/expo/skills/expo-design-system)<br>([GitHub](https://github.com/expo/skills/tree/main/plugins/expo/skills/expo-design-system)) |
| **expo-ui** | SwiftUI & Jetpack Compose native primitives with `@expo/ui` | `.agents/skills/expo-ui/SKILL.md` | [skills.sh/expo/skills/expo-ui](https://skills.sh/expo/skills/expo-ui)<br>([GitHub](https://github.com/expo/skills/tree/main/plugins/expo/skills/expo-ui)) |
| **expo-project-structure** | Standardized Expo Router folder organization & boundary rules | `.agents/skills/expo-project-structure/SKILL.md` | [skills.sh/expo/skills/expo-project-structure](https://skills.sh/expo/skills/expo-project-structure)<br>([GitHub](https://github.com/expo/skills/tree/main/plugins/expo/skills/expo-project-structure)) |
| **frontend-design** | Distinctive, production-grade UI design & anti-slop guidelines | `.agents/skills/frontend-design/SKILL.md` | [skills.sh/anthropics/skills/frontend-design](https://skills.sh/anthropics/skills/frontend-design)<br>([GitHub](https://github.com/anthropics/skills/tree/main/skills/frontend-design)) |
| **ui-ux-pro-max** | 50+ UI aesthetics, Fintech color palettes, ergonomics & WCAG 2.1 AA | `.agents/skills/ui-ux-pro-max/SKILL.md` | [skills.sh/nextlevelbuilder/ui-ux-pro-max-skill](https://skills.sh/nextlevelbuilder/ui-ux-pro-max-skill)<br>([GitHub](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)) |
| **design-mobile-apps** | Design mobile app screens with Sleek, edit projects, and implement designs in React Native or HTML | `.agents/skills/design-mobile-apps/SKILL.md` | [skills.sh/designed-by-ai/skills](https://skills.sh/designed-by-ai/skills)<br>([GitHub](https://github.com/designed-by-ai/skills)) |
| **nestjs-best-practices** | NestJS best practices, DI, security, performance & architecture patterns | `.agents/skills/nestjs-best-practices/SKILL.md` | [skills.sh/Kadajett/agent-nestjs-skills](https://skills.sh/Kadajett/agent-nestjs-skills)<br>([GitHub](https://github.com/kadajett/agent-nestjs-skills)) |
| **postgresql-best-practices** | PostgreSQL development best practices for schema design, query optimization & DBA | `.agents/skills/postgresql-best-practices/SKILL.md` | [skills.sh/Mindrally/skills](https://skills.sh/Mindrally/skills)<br>([GitHub](https://github.com/mindrally/skills)) |
| **expo-tailwind-setup** | Tailwind CSS v4 in Expo with react-native-css and NativeWind for universal styling | `.agents/skills/expo-tailwind-setup/SKILL.md` | [skills.sh/expo/skills/expo-tailwind-setup](https://skills.sh/expo/skills/expo-tailwind-setup)<br>([GitHub](https://github.com/expo/skills/tree/main/plugins/expo/skills)) |
| **supabase-postgres-best-practices** | Postgres performance rules, schema design, indexes, and connection optimization | `.agents/skills/supabase-postgres-best-practices/SKILL.md` | [skills.sh/supabase/agent-skills](https://skills.sh/supabase/agent-skills)<br>([GitHub](https://github.com/supabase/agent-skills)) |

---

## 3. Mandatory UI & Design Prompt Rules

Whenever a user request, prompt, or task involves **UI, UX, frontend design, screen layout, mobile components, or styling**:

1. **`ui-ux-pro-max`** (`.agents/skills/ui-ux-pro-max/SKILL.md`) **MUST** be loaded and applied for design intelligence, Fintech color palettes, typography scales, 4-point spacing grids, and pixel-perfect visual fidelity.
2. **`frontend-design`** (`.agents/skills/frontend-design/SKILL.md`) **MUST** be loaded and applied for distinctive visual hierarchy, intentional aesthetic direction, and anti-slop typography.
3. **`expo-tailwind-setup`** (`.agents/skills/expo-tailwind-setup/SKILL.md`) **MUST** be followed for universal Tailwind CSS styling via `@/tw` wrappers (`View`, `Text`, `Pressable`, `ScrollView`, etc.).
4. **Mandatory Tailwind CSS Usage:** Whenever styling or building screens and components, **ALWAYS use Tailwind CSS** utility classes with theme design tokens instead of raw custom styles.
5. **`expo-ui`** (`.agents/skills/expo-ui/SKILL.md`) **MUST** be loaded and applied when building or modifying screens, bottom sheets, native primitives, pickers, toggles, and form controls.
6. Combine with **`expo-design-system`** for design token contracts and anti-slop guidelines.
7. **Mandatory Virtualized List (FlatList & Pagination):** For all long, repetitive, or dynamic lists (transactions, e-statements, beneficiaries, logs), **ALWAYS implement `FlatList` with pagination** (loading 10 by 10 items on scroll to bottom via `onEndReached` with a bottom activity indicator), avoiding raw `ScrollView + map()`.
8. Always reference and mirror the visual specifications in `docs/design/` (ambient gradients, glow, corner radii, typography hierarchy, and spacing).
9. **No Arrow Icons on Buttons:** **NEVER** add arrow icons (`ArrowRight`, `ChevronRight`, `->`, `→`) inside buttons or action CTAs. Keep button text clean, centered, and self-contained.

---

## 4. Directory Structure

```text
.
├── .agents/                    # Standard Antigravity & Agent customization root
│   ├── agents/                 # Specialist role prompts
│   │   ├── cto.md
│   │   ├── senior-architect.md
│   │   ├── senior-backend.md
│   │   ├── senior-qa.md
│   │   └── senior-devops.md
│   ├── rules/                  # Workspace enforcement rules
│   │   └── ui-prompts.md       # Mandatory UI skill loading rule
│   └── skills/                 # On-demand runbooks & procedural knowledge
│       ├── expo-design-system/
│       │   └── SKILL.md
│       ├── expo-ui/
│       │   └── SKILL.md
│       ├── expo-project-structure/
│       │   └── SKILL.md
│       ├── frontend-design/
│       │   └── SKILL.md
│       ├── ui-ux-pro-max/
│       │   └── SKILL.md
│       ├── design-mobile-apps/
│       │   └── SKILL.md
│       ├── nestjs-best-practices/
│       │   └── SKILL.md
│       └── postgresql-best-practices/
│           └── SKILL.md
├── .claude/                    # Symlinks for Claude Code & Cursor compatibility
│   ├── agents -> ../.agents/agents
│   ├── rules -> ../.agents/rules
│   └── skills -> ../.agents/skills
├── AGENTS.md                   # This registry & guide
└── CLAUDE.md                   # Core project instructions & banking rules
```
