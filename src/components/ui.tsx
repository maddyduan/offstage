// Design-system primitives — implemented from replica/design/components.md.
// Tokens only (semantic Tailwind classes), no raw hex. Accessible bases.
import { useI18n } from '../i18n';
import React, { useEffect, useRef } from 'react';
import { X, Check, ChevronDown } from 'lucide-react';

// ---------- Button ----------
type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
};
export function Button({ variant = 'primary', size = 'md', loading, className = '', children, disabled, ...rest }: ButtonProps) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const v = {
    primary: 'bg-accent text-on-accent hover:bg-accent-hover',
    secondary: 'bg-surface text-text border border-border-input hover:bg-surface-alt',
    ghost: 'bg-transparent text-muted hover:bg-surface-alt hover:text-text',
    danger: 'bg-danger-soft text-danger hover:brightness-95',
  }[variant];
  const s = { sm: 'h-9 px-3 text-xs', md: 'h-11 px-4 text-sm', lg: 'h-12 px-5 text-sm' }[size];
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`u-lift inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors duration-fast ease-smooth focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-45 disabled:cursor-not-allowed ${v} ${s} ${className}`}
    >
      {loading && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />}
      {children}
    </button>
  );
}

// ---------- StatusBadge ----------
export type BadgeTone = 'info' | 'accent' | 'warn' | 'success' | 'danger' | 'neutral';
export function Badge({ tone = 'neutral', children }: { tone?: BadgeTone; children: React.ReactNode }) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const t = {
    info: 'bg-info-soft text-info',
    accent: 'bg-accent-soft text-accent',
    warn: 'bg-warning-bg text-orange',
    success: 'bg-success-soft text-success-text',
    danger: 'bg-danger-soft text-danger',
    neutral: 'bg-surface-alt text-muted',
  }[tone];
  return <span className={`inline-flex items-center rounded-pill px-2 py-0.5 text-xs font-semibold ${t}`}>{children}</span>;
}

// Map domain statuses to badge tones.
export function statusTone(s: string): BadgeTone {
  const map: Record<string, BadgeTone> = {
    confirmed: 'info', in_progress: 'accent', due_soon: 'warn', overdue: 'danger',
    completed: 'success', cancelled: 'neutral', invoiced: 'warn', paid: 'success',
    draft: 'neutral', sent: 'accent', partial: 'warn', voided: 'danger',
    to_pitch: 'neutral', pitched: 'accent', in_conversation: 'accent', negotiating: 'warn',
    follow_up: 'warn', to_do: 'neutral', submitted: 'accent', approved: 'info', posted: 'success',
  };
  return map[s] ?? 'neutral';
}
export function niceStatus(s: string): string {
  return s.split('_').map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
}

// ---------- Field / Input / Textarea ----------
export function Field({ label, required, help, error, children }: {
  label: string; required?: boolean; help?: string; error?: string; children: React.ReactNode;
}) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const id = React.useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs font-medium text-text">
        {label}{required && <span className="text-danger"> *</span>}
      </label>
      {React.isValidElement(children) ? React.cloneElement(children as React.ReactElement<any>, { id, 'aria-invalid': !!error, 'aria-describedby': help || error ? id + '-d' : undefined }) : children}
      {(help || error) && <span id={id + '-d'} className={`text-xs ${error ? 'text-danger' : 'text-muted'}`}>{error || help}</span>}
    </div>
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement> & { error?: boolean }) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const { error, className = '', ...rest } = props;
  return <input {...rest} className={`h-10 w-full rounded-md border bg-surface px-3 text-sm text-text placeholder:text-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent ${error ? 'border-danger' : 'border-border-input'} ${className}`} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { max?: number }) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const { max = 5000, className = '', ...rest } = props;
  const val = (props.value as string) ?? '';
  return (
    <div className="flex flex-col gap-1">
      <textarea {...rest} className={`min-h-20 w-full rounded-md border border-border-input bg-surface p-3 text-sm text-text placeholder:text-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent ${className}`} />
      <span className={`self-end text-xs ${val.length >= max ? 'text-orange' : 'text-subtle'}`}>{val.length}/{max}</span>
    </div>
  );
}

// ---------- Select ----------
export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const { className = '', children, ...rest } = props;
  return (
    <div className="relative">
      <select {...rest} className={`h-10 w-full appearance-none rounded-md border border-border-input bg-surface pl-3 pr-8 text-sm text-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent ${className}`}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 top-3 h-4 w-4 text-subtle" aria-hidden />
    </div>
  );
}

// ---------- Segmented / ToggleGroup ----------
export function Segmented<T extends string>({ options, value, onChange, ariaLabel }: {
  options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; ariaLabel: string;
}) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  return (
    <div role="radiogroup" aria-label={ariaLabel} className="inline-flex w-fit self-start overflow-hidden rounded-md border border-border">
      {options.map(o => (
        <button key={o.value} role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={`px-3 py-1.5 text-sm transition-colors ${value === o.value ? 'bg-accent-soft font-semibold text-accent' : 'bg-surface text-muted hover:bg-surface-alt'}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ---------- ChipMultiSelect ----------
export function ChipGroup({ options, value, onChange, multi = true, ariaLabel }: {
  options: { value: string; label?: string }[]; value: string[]; onChange: (v: string[]) => void; multi?: boolean; ariaLabel: string;
}) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  return (
    <div role="group" aria-label={ariaLabel} className="flex flex-wrap gap-2">
      {options.map(o => {
        const on = value.includes(o.value);
        const label = o.label ?? tr(o.value);
        return (
          <button key={o.value} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter(v => v !== o.value) : (multi ? [...value, o.value] : [o.value]))}
            className={`inline-flex items-center gap-1 rounded-pill border px-3 py-1.5 text-xs transition-colors ${on ? 'border-accent bg-accent-soft font-semibold text-accent' : 'border-border-input bg-surface text-muted hover:bg-surface-alt'}`}>
            {on && <Check className="h-3 w-3" aria-hidden />}{label}
          </button>
        );
      })}
    </div>
  );
}

// ---------- Switch ----------
export function Switch({ checked, onChange, label, description }: {
  checked: boolean; onChange: (v: boolean) => void; label: string; description?: string;
}) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const id = React.useId();
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0">
        <label htmlFor={id} className="text-sm font-medium text-text">{label}</label>
        {description && <p id={id + '-d'} className="mt-0.5 text-xs text-muted">{description}</p>}
      </div>
      <button id={id} type="button" role="switch" aria-checked={checked} aria-describedby={description ? id + '-d' : undefined}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-pill border transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${checked ? 'border-accent bg-accent' : 'border-border-input bg-surface-alt'}`}>
        <span className={`absolute top-[2px] h-3.5 w-3.5 rounded-full transition-all ${checked ? 'left-[18px] bg-white' : 'left-[2px] bg-subtle'}`} />
      </button>
    </div>
  );
}

// ---------- ProgressBar ----------
export function ProgressBar({ value, max, tone = 'accent', label }: { value: number; max: number; tone?: 'accent' | 'success' | 'warn'; label?: string }) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const pct = max > 0 ? Math.min(100, Math.round(value / max * 100)) : 0;
  const c = { accent: 'bg-accent', success: 'bg-success', warn: 'bg-orange' }[tone];
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} className="h-2 w-full overflow-hidden rounded-pill bg-surface-alt">
      <div className={`h-full ${c}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

// ---------- Modal ----------
// Stack of open dialogs: Escape and body scroll-lock only apply to the topmost
// one, so a dialog opened from inside another (e.g. Add client from New prospect)
// closes itself first without tearing down the dialog beneath it.
const modalStack: Array<() => void> = [];
export function Modal({ open, onClose, title, subtitle, size = 'md', children, footer }: {
  open: boolean; onClose: () => void; title: string; subtitle?: string;
  size?: 'sm' | 'md'; children: React.ReactNode; footer?: React.ReactNode;
}) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    modalStack.push(onClose);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && modalStack[modalStack.length - 1] === onClose) onClose();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.activeElement as HTMLElement;
    ref.current?.focus();
    document.body.style.overflow = 'hidden';
    return () => {
      const i = modalStack.lastIndexOf(onClose);
      if (i >= 0) modalStack.splice(i, 1);
      document.removeEventListener('keydown', onKey);
      if (modalStack.length === 0) document.body.style.overflow = '';
      prev?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-overlay-50 p-4 py-10" onMouseDown={e => { if (e.target === e.currentTarget && modalStack[modalStack.length - 1] === onClose) onClose(); }}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}
        className={`w-full rounded-lg bg-surface shadow-modal outline-none ${size === 'sm' ? 'max-w-md' : 'max-w-2xl'}`}>
        <div className="flex items-start justify-between border-b border-border p-5">
          <div><h2 className="text-base font-semibold text-text">{title}</h2>{subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}</div>
          <button onClick={onClose} aria-label={tr('Close dialog')} className="rounded-sm p-1 text-muted hover:bg-surface-alt focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"><X className="h-4 w-4" /></button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto p-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-border p-4">{footer}</div>}
      </div>
    </div>
  );
}

// ---------- Card / SectionHeader / StatCard ----------
export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  return <div className={`u-lift rounded-lg border border-border bg-surface p-5 shadow-card hover:shadow-pop ${className}`}>{children}</div>;
}
export function StatCard({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  return (
    <Card className="!p-4">
      <div className="flex items-center justify-between">
        <div><div className="text-lg font-semibold text-text">{value}</div><div className="mt-0.5 text-xs text-muted">{label}</div></div>
        {icon}
      </div>
    </Card>
  );
}

// ---------- AlertBanner ----------
export function Alert({ tone, children }: { tone: 'warn' | 'mismatch' | 'danger'; children: React.ReactNode }) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const t = {
    warn: 'border-warning-strong bg-warning-bg text-warning',
    mismatch: 'border-warning-strong bg-surface text-orange',
    danger: 'border-danger bg-danger-soft text-danger',
  }[tone];
  return <div role="status" className={`flex items-start gap-2 rounded-md border px-3 py-2 text-sm ${t}`}><span aria-hidden>⚠</span><div>{children}</div></div>;
}

// ---------- EmptyState ----------
export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: React.ReactNode }) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-pill bg-accent-soft text-accent">＋</div>
      <p className="text-sm font-semibold text-text">{title}</p>
      {hint && <p className="max-w-xs text-xs text-muted">{hint}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

// ---------- FilterTabs ----------
export function FilterTabs({ options, value, onChange }: {
  options: { value: string; label: React.ReactNode; count?: number }[]; value: string; onChange: (v: string) => void;
}) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  return (
    <div role="tablist" aria-label={tr('Filter by status')} className="flex flex-wrap gap-1 border-b border-border">
      {options.map(o => (
        <button key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}
          className={`-mb-px border-b-2 px-3 py-2 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${value === o.value ? 'border-accent font-semibold text-accent' : 'border-transparent text-muted hover:text-text'}`}>
          {o.label}{o.count !== undefined && <span className="ml-1 text-xs text-subtle">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

// ---------- Avatar ----------
export function Avatar({ name }: { name: string }) {
  const { t: tr, status: trStatus, lang: trLang, pick: pick } = useI18n();
  const initials = name.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  return <span aria-hidden className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-pill bg-info-soft text-xs font-bold text-info">{initials}</span>;
}
