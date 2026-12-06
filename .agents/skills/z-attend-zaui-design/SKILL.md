---
name: z-attend-zaui-design
description: >-
  Design and refine Z-Attend interfaces across both Zalo Mini App (ZaUI / zmp-ui + Tailwind)
  and Lecturer Web Dashboard (React + Tailwind). Use this skill when building, redesigning,
  or auditing UI screens, typography, color tokens, layout rhythm, and motion for Z-Attend.
---

# Z-Attend Frontend & ZaUI Design System

Merge disciplined visual craft with **ZaUI (`zmp-ui`)** mobile ergonomics and dense **Lecturer Web Dashboard** clarity. Every screen must open directly into its real task with crisp hierarchy, purposeful color, and zero decorative clutter.

## 1. Visual Direction & Shared Design Tokens

Use one unified academic-marine palette shared between the Zalo Mini App and the Lecturer Web Dashboard:

```css
:root {
  --bg-canvas: #f8fafc;       /* Crisp gallery slate */
  --bg-surface: #ffffff;      /* Primary workspace surface */
  --bg-subtle: #f1f5f9;       /* Secondary tint surface */
  --border-hairline: #e2e8f0; /* 1px structural divider */
  --text-primary: #0f172a;    /* Deep ink (WCAG AAA) */
  --text-muted: #475569;      /* Secondary metadata (WCAG AA >= 4.5:1) */
  --accent-zalo: #0068ff;     /* Zalo Marine primary action */
  --accent-zalo-hover: #0052cc;
  --status-safe: #059669;     /* Present / Safe / Approved */
  --status-warn: #d97706;     /* Late / Warning */
  --status-danger: #dc2626;   /* Absent / Critical / Rejected */
}
```

- Reserve semantic colors (`emerald`, `amber`, `rose`) strictly for genuine attendance status, GPS range validity, or AI risk state. Never use decorative rainbow tags.

## 2. Typography Discipline

- **Font stack**: Use a single clean geometric/neo-grotesk sans (`Plus Jakarta Sans` or `Be Vietnam Pro` for crisp Vietnamese diacritics, falling back to `system-ui`).
- **Tabular numbers**: Apply `font-variant-numeric: tabular-nums` (`tabular-nums`) to QR countdown timers, GPS distances (`14.2m`), attendance ratios, and AI risk scores (`82/100`) instead of adding a monospace font.
- **Strict body scale (3 sizes)**:
  - Section heading: `text-lg` / `text-xl` (`font-semibold`, `tracking-[-0.02em]`)
  - Primary body & controls: `text-sm` (`14px`)
  - Secondary metadata & table headers: `text-[13px]` (`0.8125rem` — never place `< 13px` text above the fold)
- Use **sentence case** for UI labels and table headers (avoid `ALL CAPS` micro-labels with heavy tracking).

## 3. ZaUI (`zmp-ui`) Synchronization Rules (Mobile Mini App)

- **Native layout rhythm**: Always wrap screens in `<Page>` with `<Header>` and fixed `<AppBottomNavigation />`, keeping safe-area padding (`pt-16 pb-24`).
- **One primary action per viewport**: On the Check-in screen, let the primary QR scan button (`bg-[#0068ff]`, `h-14`) command attention without competing ghost buttons or nested card borders.
- **Zalo Policy Compliance**: Always present a concise, plain-language `<Modal>` explaining Camera & GPS usage before invoking `scanQRCode` or `getLocation`.
- **Flat surface grouping**: Inside ZaUI `<Box>`, separate items with `1px` dividers (`divide-y divide-slate-100`) or subtle surface tint (`bg-slate-50`) instead of bordered cards nested inside cards.

## 4. Lecturer Web Dashboard Rules (Desktop Console)

- **Open directly into live controls**: Zero marketing hero banners. The opening viewport immediately shows the active session controls, Live QR stage, and real-time attendance feed.
- **Single-line navigation & strong brand presence**: Give the `Z-Attend` wordmark noticeably stronger weight/scale than navigation links, and use clean surface separation (`border-b border-slate-200`) on headers.
- **No decorative clutter**:
  - Start sections directly with `<h1>` or `<h2>` (zero eyebrow kickers or `01`/`02` prefixes).
  - Zero decorative non-interactive pills/chips above headings or inside stat cards; reserve status pills strictly for semantic table/review cells.
  - Use connected segmented controls or `<select>` for filters/modes rather than clusters of bordered buttons.
  - No nested card-in-card cages.

## 5. Motion & Accessibility

- Use explicit transition properties (`transition-colors`, `transition-transform`, `transition-opacity`, duration `150ms–200ms`, `cubic-bezier(0.22, 1, 0.36, 1)`). **Never** use `transition-all`.
- Avoid idle bouncing or spinning loops on static UI icons.
- Always honor `@media (prefers-reduced-motion: reduce)`.

## 6. Visual Verification Checklist

Before finishing any UI change:
1. Run the local dev server and inspect both **Desktop (`1280x800`)** and **Mobile (`390x844`)** viewports.
2. Verify zero horizontal overflow, clean Vietnamese typography, WCAG AA contrast, and working interactive states (Live QR rotation, Excel import/export, AI risk table, 1-click leave approval).
