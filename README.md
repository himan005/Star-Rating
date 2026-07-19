# ⭐ Angular Star Rating Component

A fully-featured, accessible, and reactive **Star Rating** component built with Angular 19. Supports half-star precision, keyboard navigation, Angular Reactive Forms integration, tooltip hover display, and full ARIA accessibility.

---

## 📋 Table of Contents

- [Features](#-features)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Component API](#-component-api)
- [Architecture & Logic Deep Dive](#-architecture--logic-deep-dive)
  - [State Management](#state-management)
  - [Half-Star Fill Logic](#half-star-fill-logic)
  - [Mouse Interaction Flow](#mouse-interaction-flow)
  - [Star Rendering (SVG Layering)](#star-rendering-svg-layering)
  - [Keyboard Navigation](#keyboard-navigation)
  - [ControlValueAccessor Integration](#controlvalueaccessor-integration)
  - [Accessibility (ARIA)](#accessibility-aria)
- [Usage Examples](#-usage-examples)
- [Styling & Customization](#-styling--customization)
- [Running Locally](#-running-locally)

---

## ✨ Features

| Feature | Description |
|---|---|
| 🌗 **Half-Star Precision** | Hover over the left half of a star to select `.5` values |
| ⌨️ **Full Keyboard Support** | Arrow keys, Home, End, Enter, Space |
| ♿ **ARIA Accessible** | `role="radiogroup"`, `aria-live` announcements, screen-reader labels |
| 📋 **Reactive Forms** | Implements `ControlValueAccessor` — works with `formControlName` |
| 🎨 **CSS Custom Properties** | Fully themeable via CSS variables |
| 📐 **3 Sizes** | `sm`, `md`, `lg` via `[size]` input |
| 💬 **Hover Tooltip** | Shows the numeric value while hovering |
| 🔒 **Readonly Mode** | Disables interaction, shows current value only |
| 🔢 **Configurable Max** | Any number of stars via `[max]` input |

---

## 📁 Project Structure

```
src/
└── app/
    ├── star-rating/
    │   ├── star-rating.component.ts      # Component logic & state
    │   ├── star-rating.component.html    # Template & SVG rendering
    │   └── star-rating.component.scss    # Styles & CSS variables
    ├── rating-form/
    │   ├── rating-form.component.ts      # Demo form using the component
    │   ├── rating-form.component.html    # Reactive form template
    │   └── rating-form.component.scss    # Form styles
    ├── app.component.ts                  # Root component
    ├── app.config.ts                     # Application providers
    └── app.routes.ts                     # Routing configuration
```

---

## 🚀 Getting Started

```bash
# Install dependencies
npm install

# Start the development server
ng serve

# Open in browser
# http://localhost:4200
```

---

## 📦 Component API

### Inputs

| Input | Type | Default | Description |
|---|---|---|---|
| `max` | `number` | `5` | Total number of stars |
| `precision` | `'full' \| 'half'` | `'half'` | Allow half-star selection or full stars only |
| `readonly` | `boolean` | `false` | Disable all interaction |
| `showValue` | `boolean` | `true` | Show numeric value label (e.g., `3.5 / 5`) |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Visual size of the stars |
| `ariaLabel` | `string` | `'Star Rating'` | ARIA label for the star group |

### Outputs

| Output | Type | Description |
|---|---|---|
| `valueChange` | `EventEmitter<number>` | Emitted every time the user selects a rating |

### Forms API

Implements Angular's `ControlValueAccessor`, so it works natively with both **Reactive Forms** and **Template-driven Forms**.

```html
<!-- Reactive Forms -->
<app-star-rating formControlName="rating" [precision]="'half'"></app-star-rating>

<!-- Template-driven Forms -->
<app-star-rating [(ngModel)]="myRating"></app-star-rating>

<!-- Standalone with output -->
<app-star-rating [max]="10" (valueChange)="onRate($event)"></app-star-rating>
```

---

## 🧠 Architecture & Logic Deep Dive

### State Management

The component tracks rating state using **three separate numeric variables**:

```
selectedValue   ← The confirmed, clicked rating (persists after mouse leaves)
internalValue   ← Mirror of selectedValue; used for template display & ControlValueAccessor
hoverValue      ← Temporary hover preview (0 when not hovering)
```

> **Why two variables (`selectedValue` and `internalValue`)?**
> `internalValue` is the value exposed to Angular's form system via `writeValue()`.
> Both are always kept in sync — `select()` sets both, and `writeValue()` also sets both.
> This ensures the template display, form bindings, and fill-percentage calculations all read the same value.

The active value used for rendering is determined by:

```typescript
const activeValue = this.isHovering ? this.hoverValue : this.selectedValue;
```

This means:
- While hovering → stars reflect the **hover preview**
- After mouse leaves → stars snap back to the **selected value**

---

### Half-Star Fill Logic

The core visual calculation lives in `getFillPercentage(star: number)`:

```typescript
getFillPercentage(star: number): number {
  const activeValue = this.isHovering ? this.hoverValue : this.selectedValue;
  const fill = activeValue - (star - 1);

  if (fill >= 1) return 100;            // fully filled star
  if (fill <= 0) return 0;             // empty star
  return Math.round(fill * 100);       // partial fill (e.g. 50 for half)
}
```

**How it works — example with `activeValue = 3.5`:**

| Star | Calculation `fill = 3.5 - (star - 1)` | Result |
|---|---|---|
| 1 | `3.5 - 0 = 3.5` → `>= 1` | **100%** (full) |
| 2 | `3.5 - 1 = 2.5` → `>= 1` | **100%** (full) |
| 3 | `3.5 - 2 = 1.5` → `>= 1` | **100%** (full) |
| 4 | `3.5 - 3 = 0.5` → between 0 and 1 | **50%** (half) |
| 5 | `3.5 - 4 = -0.5` → `<= 0` | **0%** (empty) |

This formula elegantly handles **any fractional precision** (not just halves), making it extensible for future use.

---

### Mouse Interaction Flow

#### `onStarEnter(index)` — mouse enters a star button

```typescript
onStarEnter(index: number): void {
  this.isHovering = true;
  this.hoverValue = index + 1;  // default to full star on entry
  this.showTooltip(this.hoverValue);
}
```

Sets hover to full star immediately on entry. As the mouse moves, `onStarMove` refines it.

#### `onStarMove(event, index)` — mouse moves within a star button

```typescript
onStarMove(event: MouseEvent, index: number): void {
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
  const x = event.clientX - rect.left;       // cursor X relative to star button
  const isLeftHalf = x < rect.width / 2;     // is cursor in the left 50%?
  const newValue = isLeftHalf ? index + 0.5 : index + 1;
  this.hoverValue = newValue;
  this.showTooltip(newValue);
}
```

**The key half-star detection:** By comparing the cursor X position to half the button width, the component determines if the user is hovering the left (half) or right (full) side. Since `index` is 0-based:

| Action | Calculation | `hoverValue` |
|---|---|---|
| Hover left of star 1 | `0 + 0.5` | `0.5` |
| Hover right of star 1 | `0 + 1` | `1.0` |
| Hover left of star 3 | `2 + 0.5` | `2.5` |
| Hover right of star 3 | `2 + 1` | `3.0` |

#### `onMouseLeave()` — mouse leaves the widget

```typescript
onMouseLeave(): void {
  this.hoverValue = 0;
  this.isHovering = false;
  this.hideTooltip();
}
```

Resets hover state. `getFillPercentage` will now use `selectedValue`, restoring the confirmed rating visually.

#### `select(value)` — user clicks to confirm rating

```typescript
select(value: number): void {
  const rounded = this.precision === 'half' ? value : Math.round(value);
  this.selectedValue = rounded;
  this.internalValue = rounded;   // keep both in sync
  this.hoverValue = 0;
  this.isHovering = false;
  this.onChange(rounded);         // notify Angular forms
  this.onTouched();               // mark control as touched
  this.valueChange.emit(rounded); // emit for template binding
  this.announce(`Rating set to ${rounded.toFixed(1)} out of ${this.max} stars`);
  this.hideTooltip();
}
```

The click handler in the template:

```html
(click)="select(hoverValue || star)"
```

- If `hoverValue` is non-zero → uses it (could be `2.5`, `3.0`, etc.)
- If `hoverValue` is `0` (edge case) → falls back to `star` (full-star index)

---

### Star Rendering (SVG Layering)

Each star is rendered using **two overlapping SVG layers** inside a `<button>`:

```
.star-visual  (position: relative)
├── .star-empty (SVG)              ← always visible, grey/empty color
└── .star-filled-wrapper           ← overflow:hidden div, width = fill%
        └── .star-filled (SVG)     ← always full-width gold star, clipped by parent
```

```html
<!-- Empty star: always rendered full-size in grey -->
<svg class="star-empty" viewBox="0 0 24 24">...</svg>

<!-- Filled star: width-clipped by its wrapper -->
<div class="star-filled-wrapper" [style.width.%]="getFillPercentage(star)">
  <svg class="star-filled" viewBox="0 0 24 24">...</svg>
</div>
```

**Why this approach?**
The `star-filled-wrapper` has `overflow: hidden` and its `width` is driven by `getFillPercentage()`. The inner SVG is always the full star width (`--star-size`). By shrinking the wrapper's width, we clip the gold star from the right — creating a clean partial fill with a smooth CSS `transition: width 150ms ease` animation.

This is more robust than `clip-path` because it avoids SVG coordinate complexities and transitions naturally.

---

### Keyboard Navigation

The component implements the [ARIA radiogroup keyboard pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/):

| Key | Action |
|---|---|
| `ArrowRight` / `ArrowUp` | Increase rating by 1 step (`0.5` in half mode, `1` in full mode) |
| `ArrowLeft` / `ArrowDown` | Decrease rating by 1 step |
| `Home` | Jump to minimum rating (first step value) |
| `End` | Jump to maximum rating (`max` stars) |
| `Enter` / `Space` | Confirm current hover value as selected rating |

After each keyboard selection, `focusByValue()` moves focus to the star button that owns the new value:

```typescript
private focusByValue(value: number): void {
  // e.g. value 2.5 → Math.ceil(2.5) - 1 = index 1 → star button #2
  const idx = Math.ceil(value) - 1;
  this.starButtons.toArray()[idx]?.nativeElement.focus();
}
```

---

### ControlValueAccessor Integration

The component registers itself as a custom form control via Angular's `NG_VALUE_ACCESSOR` token:

```typescript
providers: [
  {
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => StarRatingComponent),
    multi: true
  }
]
```

**The four required `ControlValueAccessor` methods:**

| Method | Called when... | What we do |
|---|---|---|
| `writeValue(value)` | Form model is set programmatically | Snap `selectedValue` & `internalValue` to the new value (with half-star rounding) |
| `registerOnChange(fn)` | Angular registers its change notifier | Store `fn` → call it inside `select()` |
| `registerOnTouched(fn)` | Angular registers its touched notifier | Store `fn` → call it inside `select()` |
| `setDisabledState(isDisabled)` | Form control is disabled/enabled | Toggle `this.readonly` |

The `writeValue` method handles precision rounding for incoming form values:

```typescript
writeValue(value: number): void {
  // Rounds to nearest 0.5: e.g. 3.7 → 3.5, 3.3 → 3.5, 4.1 → 4.0
  const rounded = this.precision === 'half' && value
    ? Math.round(value * 2) / 2
    : value ?? 0;
  this.internalValue = rounded;
  this.selectedValue = rounded;
}
```

---

### Accessibility (ARIA)

The component is built with accessibility as a first-class concern:

```html
<div role="radiogroup"
     [attr.aria-label]="ariaLabel"
     [attr.aria-readonly]="readonly">

  <!-- Live region: announces value changes to screen readers -->
  <div class="sr-only" aria-live="polite" aria-atomic="true">
    {{ liveRegionText }}
  </div>

  <!-- Each star is a radio-like button -->
  <button
    [attr.aria-checked]="isStarActive(star)"
    [attr.aria-posinset]="i + 1"
    [attr.aria-setsize]="max"
    [attr.tabindex]="i === 0 || isStarActive(star) ? 0 : -1">

    <!-- Descriptive label read by screen readers (visually hidden) -->
    <span class="sr-only">{{ getLabel(star) }}</span>
    <!-- example output: "3.5 stars, 50% filled on star 4" -->
  </button>
</div>
```

| ARIA Attribute | Purpose |
|---|---|
| `role="radiogroup"` | Tells screen readers this is a group of mutually exclusive choices |
| `aria-label` | Names the entire group (configurable via `[ariaLabel]` input) |
| `aria-readonly` | Indicates the widget is non-interactive |
| `aria-checked` | Marks which stars are "on" in the current selection |
| `aria-posinset` / `aria-setsize` | Communicates position and total count within the set |
| Roving `tabindex` | Only the selected/first star is in the tab order (`0`); others are `-1` |
| `aria-live="polite"` | After selection, announces "Rating set to X.X out of Y stars" |

---

## 💡 Usage Examples

### Basic standalone usage

```html
<app-star-rating
  [max]="5"
  [precision]="'half'"
  [size]="'lg'"
  (valueChange)="onRatingChanged($event)">
</app-star-rating>
```

### Inside a Reactive Form

```typescript
// component.ts
ratingForm = this.fb.group({
  rating: [0, [Validators.required, Validators.min(0.5), Validators.max(5)]],
  review: ['', [Validators.required, Validators.minLength(10)]],
});

onSubmit(): void {
  if (this.ratingForm.valid) {
    console.log(this.ratingForm.value); // { rating: 3.5, review: "..." }
    this.ratingForm.reset();
  }
}
```

```html
<!-- component.html -->
<form [formGroup]="ratingForm" (ngSubmit)="onSubmit()">
  <app-star-rating
    formControlName="rating"
    [precision]="'half'"
    aria-label="Product Rating">
  </app-star-rating>

  @if(ratingForm.get('rating')?.invalid && ratingForm.get('rating')?.touched) {
    <span class="error">Please provide at least 0.5 stars</span>
  }

  <button type="submit" [disabled]="ratingForm.invalid">Submit</button>
</form>
```

### Readonly display

```html
<app-star-rating [readonly]="true" [max]="5" [showValue]="true"></app-star-rating>
```

---

## 🎨 Styling & Customization

The component uses **CSS Custom Properties** scoped to `:host`, making it easy to theme from the parent:

```scss
// Defaults (can be overridden)
app-star-rating {
  --star-size:  1.5rem;    /* Size of each star         */
  --star-gap:   0.25rem;   /* Gap between stars         */
  --star-color: #f59e0b;   /* Filled/selected star color */
  --star-empty: #e2e8f0;   /* Empty star color          */
  --star-hover: #fbbf24;   /* Hover highlight color     */
}
```

**Built-in size variants** via the `[size]` input:

| `[size]` | Host selector | `--star-size` |
|---|---|---|
| `sm` | `:host([size="sm"])` | `1rem` |
| `md` (default) | `:host([size="md"])` | `1.5rem` |
| `lg` | `:host([size="lg"])` | `2rem` |

**Custom theme example:**

```html
<!-- Turquoise theme, extra large stars -->
<app-star-rating
  [size]="'lg'"
  style="--star-color: #06b6d4; --star-hover: #22d3ee; --star-empty: #e0f7fa;">
</app-star-rating>
```

---

## 🛠 Running Locally

```bash
# Clone the repository
git clone https://github.com/your-username/star-rating-app.git
cd star-rating-app

# Install dependencies
npm install

# Start the development server
ng serve
# → http://localhost:4200

# Run unit tests
ng test

# Build for production
ng build
```

---

## 🏗 Built With

- **[Angular 19](https://angular.dev)** — Standalone components, OnPush change detection
- **[Angular Reactive Forms](https://angular.dev/guide/forms/reactive-forms)** — Full `ControlValueAccessor` integration
- **Vanilla CSS** — CSS Custom Properties for zero-dependency theming
- **Inline SVG** — Crisp, scalable star icons at any resolution

---

## 📄 License

MIT — free to use and modify.
