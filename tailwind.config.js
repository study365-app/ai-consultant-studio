// Tailwind 설정. 화면에서 쓰는 CSS(tailwind.css)는 이 설정으로 미리 만들어 둔 파일입니다.
// index.html·eraser-core.js의 클래스를 바꿨으면 `npm run build:css`로 다시 만드세요.
// (예전에는 cdn.tailwindcss.com 스크립트를 그때그때 불러왔지만, 버전 고정·무결성 검사가 없어
//  브라우저에 저장된 API 키에 닿을 수 있는 외부 스크립트를 없앴습니다.)
/* ── v15 디자인 시스템 ─────────────────────────────────────────────────
   한 가지 서체(Pretendard) · 세 가지 색(딥네이비 #0F172A / 화이트 #FFFFFF /
   소프트 슬레이트 #F8FAFC · #E2E8F0) · 단 하나의 로열 블루(#1D4ED8) CTA.
   앱 전체에 남아 있는 색 계열(indigo·violet·emerald·amber·rose …)은
   모두 이 세 색으로 접어서, 화면 어디에도 형광·보라 그라데이션이 남지 않게 한다. */
const slate = { 50: '#F8FAFC', 100: '#F1F5F9', 200: '#E2E8F0', 300: '#CBD5E1', 400: '#94A3B8', 500: '#64748B', 600: '#475569', 700: '#334155', 800: '#1E293B', 900: '#0F172A', 950: '#0B1220' };
const primary = { 50: '#F8FAFC', 100: '#F1F5F9', 200: '#E2E8F0', 300: '#CBD5E1', 400: '#94A3B8', 500: '#64748B', 600: '#1D4ED8', 700: '#1E40AF', 800: '#1E3A8A', 900: '#0F172A', 950: '#0B1220' };
const quiet = { 50: '#F8FAFC', 100: '#F1F5F9', 200: '#E2E8F0', 300: '#CBD5E1', 400: '#94A3B8', 500: '#64748B', 600: '#334155', 700: '#1E293B', 800: '#1E293B', 900: '#0F172A', 950: '#0B1220' };


module.exports = Object.assign({
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Pretendard Variable', 'Pretendard', '-apple-system', 'BlinkMacSystemFont', 'Apple SD Gothic Neo', 'system-ui', 'sans-serif'],
        mono: ['Pretendard Variable', 'Pretendard', 'ui-monospace', 'SFMono-Regular', 'sans-serif']
      },
      colors: {
        slate: slate,
        navy: slate, ink: '#0F172A',
        royal: { DEFAULT: '#1D4ED8', 50: '#F8FAFC', 100: '#F1F5F9', 500: '#1D4ED8', 600: '#1D4ED8', 700: '#1E40AF' },
        indigo: primary, blue: primary,
        violet: quiet, purple: quiet, fuchsia: quiet, pink: quiet,
        emerald: quiet, teal: quiet, green: quiet, lime: quiet, cyan: quiet, sky: quiet,
        amber: quiet, yellow: quiet, orange: quiet,
        rose: quiet, red: quiet
      },
      borderRadius: { xl: '8px', '2xl': '10px', '3xl': '12px' },
      boxShadow: {
        sm: '0 1px 2px 0 rgba(15,23,42,0.04)',
        DEFAULT: '0 1px 3px 0 rgba(15,23,42,0.06)',
        md: '0 2px 6px -1px rgba(15,23,42,0.08)',
        lg: '0 8px 24px -12px rgba(15,23,42,0.28)'
      }
    }
  }
}, {
  content: ['./index.html', './eraser-core.js']
});
