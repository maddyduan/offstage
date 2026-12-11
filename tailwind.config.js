/** Offstage Tailwind mapping — mirrors replica/design/tailwind.config.ts.
 *  Components use semantic classes only. Rebrand by editing src/tokens.css :root. */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        'surface-alt': 'var(--surface-alt)',
        border: 'var(--border)',
        'border-input': 'var(--border-input)',
        text: 'var(--text)',
        muted: 'var(--text-muted)',
        subtle: 'var(--text-subtle)',
        accent: { DEFAULT: 'var(--accent)', hover: 'var(--accent-hover)', soft: 'var(--accent-soft)', border: 'var(--accent-border)' },
        'on-accent': 'var(--on-accent)',
        info: { DEFAULT: 'var(--info)', soft: 'var(--info-soft)' },
        warning: { DEFAULT: 'var(--warning)', bg: 'var(--warning-bg)', strong: 'var(--warning-strong)' },
        danger: { DEFAULT: 'var(--danger)', soft: 'var(--danger-soft)' },
        success: { DEFAULT: 'var(--success)', text: 'var(--success-text)', soft: 'var(--success-soft)' },
        orange: 'var(--orange-text)',
        overlay: { DEFAULT: 'var(--overlay)', 50: 'var(--overlay-50)' },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      fontSize: {
        xs: ['var(--text-xs)', { lineHeight: 'var(--leading-xs)' }],
        sm: ['var(--text-sm)', { lineHeight: 'var(--leading-sm)' }],
        base: ['var(--text-base)', { lineHeight: 'var(--leading-base)' }],
        lg: ['var(--text-lg)', { lineHeight: 'var(--leading-lg)' }],
        xl: ['var(--text-xl)', { lineHeight: 'var(--leading-xl)' }],
        display: ['var(--text-display)', { lineHeight: 'var(--leading-display)' }],
      },
      spacing: {
        0: 'var(--space-0)', 1: 'var(--space-1)', 2: 'var(--space-2)', 3: 'var(--space-3)',
        4: 'var(--space-4)', 6: 'var(--space-6)', 8: 'var(--space-8)', 12: 'var(--space-12)', 16: 'var(--space-16)',
      },
      borderRadius: { sm: 'var(--radius-sm)', md: 'var(--radius-md)', lg: 'var(--radius-lg)', pill: 'var(--radius-pill)' },
      boxShadow: { card: 'var(--shadow-card)', pop: 'var(--shadow-pop)', modal: 'var(--shadow-modal)' },
      width: { sidebar: 'var(--sidebar-width)' },
      height: { header: 'var(--header-height)' },
      maxWidth: { content: 'var(--content-max)' },
      transitionTimingFunction: { smooth: 'var(--ease)' },
    },
  },
  plugins: [],
};
