/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        bg: '#FAFAF7',
        surface: '#FFFFFF',
        border: '#E4E7E2',
        'border-strong': '#C9CFC9',
        text: { DEFAULT: '#17211D', muted: '#5F6B66', placeholder: '#9CA89A' },
        accent: {
          DEFAULT: '#0F766E',
          hover: '#0D6B63',
          dark: '#065F56',
          light: '#ECFDF9',
          border: '#99D6CF',
        },
      },
      borderRadius: { card: '12px', btn: '8px', input: '8px' },
      boxShadow: {
        card: '0 1px 3px 0 rgba(0,0,0,0.07), 0 1px 2px -1px rgba(0,0,0,0.05)',
        'card-hover': '0 4px 16px 0 rgba(0,0,0,0.09)',
        focus: '0 0 0 3px rgba(15,118,110,0.18)',
        sidebar: '1px 0 0 0 #E4E7E2',
      },
    },
  },
  plugins: [],
}
