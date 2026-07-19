import { CommonModule } from '@angular/common';
import {
  Component,
  ChangeDetectionStrategy,
  ElementRef,
  HostBinding,
  Input,
  Output,
  EventEmitter,
  OnInit, ViewChildren, QueryList, forwardRef
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, } from '@angular/forms';
export type StartSize = 'sm' | 'md' | 'lg';


@Component({
  selector: 'app-star-rating',
  imports: [CommonModule],
  templateUrl: './star-rating.component.html',
  styleUrl: './star-rating.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => StarRatingComponent),
      multi: true
    }
  ]
})
export class StarRatingComponent implements ControlValueAccessor, OnInit {
  @Input() max = 5;
  @Input() readonly = false;
  @Input() showValue = true;
  @Input() ariaLabel = "Star Rating";
  @Input() @HostBinding('attr.size') size: StartSize = 'md';
  @Input() precision: 'full' | 'half' = 'half';

  @Output() valueChange = new EventEmitter<number>();
  @ViewChildren('startBtn') starButtons!: QueryList<ElementRef<HTMLButtonElement>>;

  public internalValue: number = 0;
  public hoverValue: number = 0;
  public liveRegionText: string = '';
  public tooltipVisible: boolean = false;
  public tooltipText: string = "";
  isHovering: boolean = false;
  selectedValue: number = 0;

  get stars(): number[] {
    return Array.from({ length: this.max }, (_, i) => i + 1);
  }

  get displayValue(): string {
    const value = this.isHovering ? this.hoverValue : this.selectedValue;
    return value.toFixed(1);
  }

  private onChange: (value: number) => void = () => { };
  private onTouched: () => void = () => { };

  ngOnInit(): void {
    this.validateValue();
  }

  private validateValue(): void {
    if (this.selectedValue < 0 || this.selectedValue > this.max) {
      console.warn(`StarRating: value  ${this.selectedValue} out of bounds [0, ${this.max}]`)
    }
  }

  getFillPercentage(star: number): number {
    const activeValue = this.isHovering ? this.hoverValue : this.selectedValue
    // const value = this.hoverValue || this.internalValue;
    const fill = activeValue - (star - 1);

    if (fill >= 1) return 100;
    if (fill <= 0) return 0;
    return Math.round(fill * 100);
  }

  isStarActive(star: number): boolean {
    return this.isHovering && this.hoverValue >= star - 0.5;
  }

  getLabel(star: number): string {
    const pct = this.getFillPercentage(star);
    const value = this.isHovering ? this.hoverValue : this.selectedValue;
    // return `${star} star${star !== 1 ? 's' : ''}, ${pct}% filled`
    return `${value.toFixed(1)} stars , ${pct}% filled on star ${star}`;
  }

  writeValue(value: number): void {
    const rounded = this.precision === 'half' && value ? Math.round(value * 2) / 2 : value ?? 0;
    this.internalValue = rounded;
    this.selectedValue = rounded;
    this.validateValue();
  }

  registerOnChange(fn: (value: number) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.readonly = isDisabled;
  }

  onMouseLeave(): void {
    this.hoverValue = 0;
    this.isHovering = false;
    this.hideTooltip();
  }

  hideTooltip() {
    this.tooltipVisible = false;
  }

  onStarEnter(index: number): void {
    if (this.readonly) return;
    this.isHovering = true;
    this.hoverValue = index + 1;
    this.showTooltip(this.hoverValue)
  }

  showTooltip(value: number): void {
    this.tooltipText = value.toFixed(1);
    this.tooltipVisible = true
  }

  onStarMove(event: MouseEvent, index: number): void {
    if (this.readonly) return;
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const x = event.clientX - rect.left;
    const isLeftHalf = x < rect.width / 2;;
    const newValue = isLeftHalf ? index + 0.5 : index + 1;
    this.hoverValue = newValue;
    this.isHovering = true;
    this.showTooltip(newValue);
  }

  onKeyDown(event: KeyboardEvent, index: number): void {
    if (this.readonly) return;
    const step = this.precision === 'half' ? 0.5 : 1;
    let newValue = this.selectedValue;
    switch (event.key) {
      case "ArrowRight":
      case "ArrowUp":
        event.preventDefault();
        newValue = Math.min(this.selectedValue + step, this.max);
        this.select(newValue);
        this.focusByValue(newValue);
        break;
      case "ArrowLeft":
      case "ArrowDow":
        event.preventDefault();
        newValue = Math.max(this.selectedValue - step, 0);
        this.select(newValue);
        this.focusByValue(newValue)
        break;
      case 'Home':
        event.preventDefault();
        this.select(step);
        this.focusByValue(step);
        break;
      case 'End':
        event.preventDefault();
        this.select(this.max);
        this.focusByValue(this.max);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        const valueToSelect = this.isHovering ? this.hoverValue : (index + 1);
        this.select(valueToSelect);
        break;
    }
  }

  select(value: number): void {
    if (this.readonly) return;
    const rounded = this.precision === 'half' ? value : Math.round(value);
    this.selectedValue = rounded;
    this.internalValue = rounded;
    this.hoverValue = 0;
    this.isHovering = false;
    this.onChange(rounded);
    this.onTouched();
    this.valueChange.emit(rounded);
    this.announce(`Rating set to ${rounded.toFixed(1)} out of ${this.max} stars`);
    this.hideTooltip();
  }

  private focusByValue(value: number): void {
    const buttons = this.starButtons?.toArray();
    if (!buttons) return;
    const idx = Math.ceil(value) - 1;
    buttons[idx]?.nativeElement.focus();
  }

  private announce(message: string): void {
    this.liveRegionText = message;
    setTimeout(() => (
      this.liveRegionText = ''
    ), 1000)
  }

  /** Check if a star should show as hovered (for styling) */
  isStarHovered(star: number): boolean {
    return this.isHovering && this.hoverValue >= star - 0.5;
  }





















}
