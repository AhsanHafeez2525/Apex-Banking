---
description: Mandatory rule to load ui-ux-pro-max and expo-ui skills whenever working on UI, design, screens, or frontend components
globs: ["apps/mobile/**", "apps/web/**", "docs/design/**", "**/*.tsx", "**/*.jsx"]
alwaysApply: true
---

# UI & UX Skills Execution Rule

Whenever a user prompt, task, or feature implementation involves **UI, UX, frontend design, screen layout, styling, components, or visual Polish**:

1. **Mandatory Skill Loading:**
   - **`ui-ux-pro-max`** (`.agents/skills/ui-ux-pro-max/SKILL.md`) **MUST** be loaded and applied for design intelligence, Fintech color palettes, typography scales, spacing grids, and pixel-perfect visual fidelity.
   - **`expo-ui`** (`.agents/skills/expo-ui/SKILL.md`) **MUST** be loaded and applied when building or modifying mobile screens, sheets, toggles, controls, and native primitives in React Native / Expo.
   - Combine with **`expo-design-system`** for design tokens and anti-slop guidelines.

2. **Pixel-Perfect Execution:**
   - Always reference and match the visual specifications in `docs/design/` (ambient gradients, glow, corner radii, typography hierarchy, and spacing).
   - Never use arbitrary inline magic numbers or generic web styles on mobile.
