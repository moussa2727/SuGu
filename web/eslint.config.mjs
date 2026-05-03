import prettier from 'eslint-config-prettier';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import js from '@eslint/js';
import typescript from '@typescript-eslint/eslint-plugin';
import typescriptParser from '@typescript-eslint/parser';

export default [
  // Configuration de base JavaScript
  js.configs.recommended,

  // Configuration React
  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    plugins: {
      react,
      'react-hooks': reactHooks,
    },
    languageOptions: {
      parser: typescriptParser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        ecmaFeatures: {
          jsx: true,
        },
      },
      globals: {
        React: true,
      },
    },
    settings: {
      react: {
        version: 'detect',
      },
    },
    rules: {
      // Règles React
      'react/react-in-jsx-scope': 'off', // Pas besoin d'importer React dans Next.js 13+
      'react/prop-types': 'off', // On utilise TypeScript pour la validation des props
      'react/display-name': 'off', // Désactivé pour éviter les erreurs
      'react-hooks/exhaustive-deps': 'warn', // Warning pour les dépendances manquantes
    },
  },

  // Configuration TypeScript
  {
    files: ['**/*.{ts,tsx}'],
    plugins: {
      '@typescript-eslint': typescript,
    },
    languageOptions: {
      parser: typescriptParser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    rules: {
      // Règles TypeScript
      '@typescript-eslint/no-unused-vars': 'error',
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-non-null-assertion': 'warn',
    },
  },

  // Configuration Prettier (désactive les règles qui entrent en conflit avec Prettier)
  prettier,

  // Ignorer les fichiers et dossiers
  {
    ignores: [
      // Default ignores
      '.next/**',
      'out/**',
      'build/**',
      'next-env.d.ts',
      // Ignores supplémentaires
      'node_modules/**',
      '.git/**',
      'dist/**',
      '*.min.js',
      'coverage/**',
      '*.config.js',
      '*.config.mjs',
    ],
  },
];
