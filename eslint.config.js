import js from '@eslint/js'
import importPlugin from 'eslint-plugin-import'
import tseslint from 'typescript-eslint'

const layer = (target, from, message) => ({ target, from, message })
const FEATURES = ['app-shell', 'articles', 'backup', 'booking', 'branches', 'consent', 'doctor', 'google-account', 'hero', 'invites', 'login-events', 'maintenance', 'noor', 'procedures', 'reels', 'results', 'site-update', 'specialties', 'two-factor', 'visits', 'watermark', 'writing-assistant']

export default tseslint.config(
  { ignores: ['.next/', 'node_modules/', 'src/payload-types.ts', 'src/payload/migrations/', 'src/app/(payload)/admin/importMap.js', 'next-env.d.ts', 'android/build/'] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    plugins: { import: importPlugin },
    rules: {
      'no-console': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      'no-restricted-syntax': ['error', { selector: 'TSEnumDeclaration', message: 'Use a union of string literals.' }],
      'no-restricted-properties': ['error', { object: 'process', property: 'env', message: 'Read configuration through lib/env.ts.' }],
      'no-restricted-imports': ['error', { paths: [{ name: '@notionhq/client', message: 'Only lib/notion talks to Notion.' }] }],
      'import/no-restricted-paths': [
        'error',
        {
          zones: [
            layer('./src/domain', './src/!(domain)/**', 'domain/ depends on nothing.'),
            layer('./src/lib', './src/features', 'lib/ must not depend on features/.'),
            layer('./src/lib', './src/payload', 'lib/ must not depend on payload/.'),
            ...FEATURES.map((feature) => layer(`./src/features/${feature}`, `./src/features/!(${feature})/**`, 'Features do not import each other.')),
          ],
        },
      ],
    },
  },
  {
    files: ['scripts/**/*.mjs', 'android/*.mjs'],
    languageOptions: { globals: { process: 'readonly', Buffer: 'readonly' } },
    rules: { 'no-restricted-properties': 'off' },
  },
  {
    files: ['public/sw.js'],
    languageOptions: { globals: { self: 'readonly', caches: 'readonly', fetch: 'readonly', URL: 'readonly' } },
  },
  {
    files: ['src/lib/env.ts'],
    rules: { 'no-restricted-properties': 'off' },
  },
  {
    files: ['src/lib/notion/**', 'tests/**'],
    rules: { 'no-restricted-imports': 'off' },
  },
)
