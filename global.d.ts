// Allow side-effect imports of plain CSS files (e.g. `import './global.css'`).
// Next.js only declares `*.module.css`; newer TypeScript versions check
// side-effect imports (`noUncheckedSideEffectImports`), which triggers TS2882.
declare module '*.css';
