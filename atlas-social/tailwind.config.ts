import type { Config } from 'tailwindcss'

// Same palette as financekeem-vercel-ready so the two apps feel like one brand.
export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        charcoal: '#20242D',
        sage: '#5CA581',
        platinum: '#C1C4C8',
        softwhite: '#F6F7F9',
      },
    },
  },
  plugins: [],
} satisfies Config
