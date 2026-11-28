---
name: Warm Editorial Tactile
colors:
  surface: '#fcf9f8'
  surface-dim: '#dcd9d9'
  surface-bright: '#fcf9f8'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f6f3f2'
  surface-container: '#f0edec'
  surface-container-high: '#ebe7e7'
  surface-container-highest: '#e5e2e1'
  on-surface: '#1c1b1b'
  on-surface-variant: '#5b4038'
  inverse-surface: '#313030'
  inverse-on-surface: '#f3f0ef'
  outline: '#8f7067'
  outline-variant: '#e4beb3'
  surface-tint: '#ae3200'
  primary: '#ae3200'
  on-primary: '#ffffff'
  primary-container: '#ff5a1f'
  on-primary-container: '#541400'
  inverse-primary: '#ffb59e'
  secondary: '#655d58'
  on-secondary: '#ffffff'
  secondary-container: '#ede0da'
  on-secondary-container: '#6b635e'
  tertiary: '#5e5f5b'
  on-tertiary: '#ffffff'
  tertiary-container: '#92928e'
  on-tertiary-container: '#2a2b28'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#ffdbd0'
  primary-fixed-dim: '#ffb59e'
  on-primary-fixed: '#3a0b00'
  on-primary-fixed-variant: '#852400'
  secondary-fixed: '#ede0da'
  secondary-fixed-dim: '#d0c4bf'
  on-secondary-fixed: '#201a17'
  on-secondary-fixed-variant: '#4d4541'
  tertiary-fixed: '#e4e2dd'
  tertiary-fixed-dim: '#c8c6c2'
  on-tertiary-fixed: '#1b1c19'
  on-tertiary-fixed-variant: '#474743'
  background: '#fcf9f8'
  on-background: '#1c1b1b'
  surface-variant: '#e5e2e1'
typography:
  display-hero:
    fontFamily: EB Garamond
    fontSize: 56px
    fontWeight: '400'
    lineHeight: 64px
    letterSpacing: -0.02em
  display-hero-mobile:
    fontFamily: EB Garamond
    fontSize: 36px
    fontWeight: '400'
    lineHeight: 44px
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: EB Garamond
    fontSize: 40px
    fontWeight: '400'
    lineHeight: 48px
    letterSpacing: -0.015em
  headline-lg-mobile:
    fontFamily: EB Garamond
    fontSize: 28px
    fontWeight: '400'
    lineHeight: 36px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: EB Garamond
    fontSize: 28px
    fontWeight: '400'
    lineHeight: 36px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
    letterSpacing: -0.005em
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 24px
    letterSpacing: 0em
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 20px
    letterSpacing: 0.005em
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
rounded:
  sm: 0.5rem
  DEFAULT: 1rem
  md: 1.5rem
  lg: 2rem
  xl: 3rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-mobile: 1rem
  margin: 3rem
  margin-mobile: 1.25rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.75rem
  space-xl: 3rem
  space-xxl: 5rem
---

## Brand & Style

This design system expresses a literary, mindful, and human-crafted digital environment. Rooted in the tactile physical warmth of prestige editorial periodicals and bespoke notebook journals, it rejects the cold anonymity of typical SaaS tools. The atmosphere balances classic typographer craft with dynamic tactile interaction.

### Core Philosophy
- **Human-Centric & Deliberate:** Every element feels printed, bound, or stamped. The interface serves focus, calmness, and articulate expression.
- **Editorial Distinction:** High-contrast serif headlines evoke thoughtful literature, paired with a modern, unobtrusive humanist sans body for effortless scanning.
- **Physical Tactility:** Interfaces feature pronounced corner radii, crisp structural outlines, and hard, zero-blur drop shadows that mimic physical card stock and ink-stamped stickers.
- **Zero Digital Artifacts:** Strictly no cool blues, purples, or synthetic gradients. Color is used with decisive restraint: deep ink, warm parchment, and concentrated bursts of hot editorial vermilion-orange.

## Colors

The palette is anchored in an analog reading environment: warm off-white canvases, deep obsidian pigment, muted graphite secondary text, and high-impact editorial orange for actionable focus.

### Palette Architecture
- **Primary Ink Canvas (`#FFFFFF` & `#F9F9F8`):** The primary view relies on an open, breathable warm off-white canvas (`#F9F9F8`), with elevated cards using crisp paper white (`#FFFFFF`).
- **Obsidian Black (`#141414`):** The definitive structural color. Used for typography headlines, hard borders, button outlines, and hard offset shadows.
- **Editorial Orange (`#FF5A1F`):** High-energy, warm vermilion accent reserved strictly for focal primary CTAs, active status indicators, and deliberate emphasis.
- **Pale Peach Tint (`#FFF2EC`):** A gentle paper tint serving as subtle backgrounds for badges, secondary tags, and highlighted selections without introducing visual noise.
- **Warm Gray (`#6E6E6A`):** Humanist secondary text color ensuring AA compliance against both `#FFFFFF` and `#F9F9F8` surfaces while preserving visual softness.

## Typography

The typographic system pairs the classical literary presence of **EB Garamond** with the clear, geometric humanist clarity of **Plus Jakarta Sans** (as the closest counterpart to modern editorial sans like Figtree).

### Stylistic Directives
- **Two-Tone Phrasing:** Primary headlines employ a signature two-tone rhythm where opening thoughts sit in `#141414` (Obsidian Black) and subsequent clauses transition into muted `#6E6E6A` (Warm Gray) or italicized accents.
- **Leading & Rhythm:** Body copy uses generous line heights (`1.5` to `1.6`) to simulate comfortable reading margins in physical bookmaking.
- **Strict Role Separation:** EB Garamond is reserved exclusively for major editorial titles and thematic section intros. Interactive controls, tables, badges, and system readouts must use the humanist sans font to guarantee instant utility.

## Layout & Spacing

The layout model adheres to an open, expansive editorial canvas where whitespace accounts for 35% to 40% of the visible viewport. Information is never compressed; it is granted expansive breathing room reminiscent of broadsheet journals.

### Responsive Breakpoints & Grid Rhythm
- **Desktop (1200px+):** 12-column layout with fixed max container width of `1240px`, centered, using `1.5rem` gutters and minimum `3rem` canvas margins.
- **Tablet (768px – 1199px):** 8-column layout with `1.25rem` gutters and `2rem` margins.
- **Mobile (< 767px):** 4-column layout with `1rem` gutters and `1.25rem` outer canvas padding.

### Breathing Room
- Stacked sections must utilize generous vertical paddings (`space-xl` to `space-xxl`) to prevent the tactile card shapes from visually colliding.
- Component-level internal margins should default to comfortable cushions (`1.5rem` to `2rem`) to accentuate the generous corner curves.

## Elevation & Depth

Visual hierarchy rejects blurry software drop shadows and glossy materials in favor of physical, printed dimension. Depth is established through hard offset stamps and crisp ink boundaries.

### Hard Offset Dimension
- **Interactive Stamped Shadow:** Primary and interactive floating cards use a hard offset shadow of `3px 3px 0px #141414` with **zero blur radius**.
- **Active State Transition:** On click/press, interactive components mechanically shift down and right by `2px 2px`, reducing the offset shadow to `1px 1px 0px #141414` to produce an immediate physical "click-down" response.
- **Ghost Layering:** Secondary floating panels utilize subtle `1px solid rgba(20, 20, 20, 0.08)` perimeter borders when sitting directly on the `#F9F9F8` canvas without hard drop shadows.

## Shapes

The design system embraces an ultra-rounded, friendly, pebble-like silhouette structure that counters the severity of the obsidian ink lines.

### Geometry Specifications
- **Cards and Major Containers:** Border radius of `28px` to `32px` (`rounded-xl` equivalent).
- **Buttons and Inputs:** Pill-shaped (`9999px`) or ultra-softened roundedness (`16px` to `24px` depending on aspect ratio).
- **Pills and Badges:** Full circular arc caps (`9999px`).
- **Stroke Weights:** A consistent `2px solid #141414` line width is standard across tactile buttons, selectable card containers, and active input fields.

## Components

### Buttons
- **Primary Action (Tactile Pill):** Background `#FF5A1F` (Editorial Orange), label `#FFFFFF` in semi-bold sans, `2px solid #141414` border, `3px 3px 0px #141414` hard offset shadow. Radius is fully pill-shaped (`9999px`). Padding is `14px 28px`.
- **Secondary Action (Paper Ink):** Background `#FFFFFF`, label `#141414`, `2px solid #141414` border, `3px 3px 0px #141414` hard offset shadow.
- **Tertiary Action (Ghost):** Background transparent, label `#141414`, no shadow, subtle hover state to `#FFF2EC` with no outline.

### Badges & Chips
- **Subtle Filter Chip:** Background `#FFF2EC`, text `#FF5A1F`, border `1px solid rgba(255, 90, 31, 0.2)`, `9999px` radius, padding `6px 14px`.
- **System Neutral Chip:** Background `#F9F9F8`, text `#6E6E6A`, border `1px solid rgba(20, 20, 20, 0.1)`, `9999px` radius.

### Input Fields
- **Search & Text Input:** White background (`#FFFFFF`), `2px solid #141414` outline, `16px` to `24px` radius, padding `16px 20px`. Text sits in Obsidian Black (`#141414`) with placeholder rendered in `#6E6E6A`. When focused, append a sharp `3px 3px 0px #FF5A1F` offset shadow.

### Cards & Surfaces
- **Interactive Feature Card:** Background `#FFFFFF`, `28px` to `32px` corner radius, `2px solid #141414` border, with resting `3px 3px 0px #141414` hard offset shadow. Interior padding minimum `32px`.
- **Passive Content Tile:** Background `#F9F9F8`, `24px` radius, `1px solid rgba(20, 20, 20, 0.08)` border, zero shadow.

### Checkboxes & Radios
- **Checkbox:** `22px x 22px` box with `6px` radius, `2px solid #141414`. Checked state fills `#FF5A1F` with a crisp white checkmark icon.
- **Radio:** `22px x 22px` circle, `2px solid #141414`. Selected state displays an inner `#FF5A1F` dot with `4px` padding from the rim.

### Segmented Controls & Floating Bars
- **Floating Island Dock:** Suspended bottom toolbar with `#FFFFFF` background, `9999px` radius, `2px solid #141414` perimeter stroke, and an elevated `4px 4px 0px #141414` drop shadow. Inner items transition smoothly between warm gray inactive states and `#141414` bold active states.