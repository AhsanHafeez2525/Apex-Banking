---
description: Mandatory rule to load ui-ux-pro-max and expo-ui skills whenever working on UI, design, screens, or frontend components
globs: ["apps/mobile/**", "apps/web/**", "docs/design/**", "**/*.tsx", "**/*.jsx"]
alwaysApply: true
---

# UI & UX Skills Execution Rule

Whenever a user prompt, task, or feature implementation involves **UI, UX, frontend design, screen layout, styling, components, or visual Polish**:

1. **Mandatory Skill Loading:**
   - **`ui-ux-pro-max`** (`.agents/skills/ui-ux-pro-max/SKILL.md`) **MUST** be loaded and applied for design intelligence, Fintech color palettes, typography scales, spacing grids, and pixel-perfect visual fidelity.
   - **`frontend-design`** (`.agents/skills/frontend-design/SKILL.md`) **MUST** be loaded and applied for distinctive visual hierarchy, intentional aesthetic direction, and anti-slop typography.
   - **`expo-tailwind-setup`** (`.agents/skills/expo-tailwind-setup/SKILL.md`) **MUST** be followed for universal Tailwind CSS styling.
   - **`expo-ui`** (`.agents/skills/expo-ui/SKILL.md`) **MUST** be loaded and applied when building or modifying mobile screens, sheets, toggles, controls, and native primitives in React Native / Expo.
   - Combine with **`expo-design-system`** for design tokens and anti-slop guidelines.

2. **Mandatory Tailwind CSS Usage for Styling:**
   - **ALWAYS** use Tailwind CSS for all styling, layout, typography, borders, and colors across the mobile app.
   - Use the `@/tw` CSS-enabled components (`View`, `Text`, `Pressable`, `ScrollView`, `SafeAreaView`, `TextInput`, `TouchableOpacity`, `Image`, `cn`) with utility classes (`className="..."`).
   - Use design tokens defined in `src/global.css` (e.g. `bg-[#080D1A]`, `text-[#38BDF8]`, `text-[#F59E0B]`, `text-[#10B981]`, `text-[#EF4444]`, `text-slate-400`, `text-white`).
   - Avoid creating raw standalone `StyleSheet.create` objects for layout and typography when Tailwind utility classes cover the specification.

3. **Mandatory Virtualized List Rule (FlatList & Pagination):**
   - Whenever rendering lists of items, logs, transactions, statements, or any potentially long/growing dataset, **NEVER use ScrollView with array.map()**.
   - **ALWAYS implement `FlatList`** (or `FlashList`) with:
     - Efficient windowing / virtualization (`initialNumToRender`, `maxToRenderPerBatch`, `windowSize`).
     - **Infinite pagination / chunking** (e.g. 10 by 10 items) via `onEndReached` and `onEndReachedThreshold`.
     - Distinct **bottom loading spinner** (`ListFooterComponent`) while fetching or loading the next chunk.
     - Sticky or `ListHeaderComponent` / `ListEmptyComponent` for clean layout hierarchy.
     - Stable `keyExtractor` to prevent unnecessary re-renders.

4. **Pixel-Perfect Execution:**
   - Always reference and match the visual specifications in `docs/design/` (ambient gradients, glow, corner radii, typography hierarchy, and spacing).
   - Never use arbitrary inline magic numbers or generic web styles on mobile.

5. **No Arrow Icons in Buttons Rule:**
   - **NEVER** add arrow icons (`ArrowRight`, `ChevronRight`, `->`, `→`, etc.) inside primary, secondary, or CTA buttons.
   - Button text must be clean, centered, and self-contained (e.g. `Review Transfer`, `Confirm & Send`, `Save Payee`, `Verify Account`). Do not append arrow icons or symbols to button labels.
