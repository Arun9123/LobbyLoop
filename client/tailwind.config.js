/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      keyframes: {
        'drop-in': {
          '0%': { transform: 'translateY(-320%)', opacity: '0.85' },
          '70%': { transform: 'translateY(4%)', opacity: '1' },
          '85%': { transform: 'translateY(-2%)' },
          '100%': { transform: 'translateY(0)' },
        },
        'pop-in': {
          '0%': { transform: 'scale(0.65)', opacity: '0' },
          '70%': { transform: 'scale(1.06)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'draw-line': {
          '0%': { strokeDashoffset: '400' },
          '100%': { strokeDashoffset: '0' },
        },
      },
      animation: {
        'drop-in': 'drop-in 0.34s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'pop-in': 'pop-in 0.22s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'draw-line': 'draw-line 0.35s ease-out forwards',
      },
    },
  },
  plugins: [],
};
