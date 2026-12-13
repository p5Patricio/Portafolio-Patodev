import type { TechId } from '../components/TechIcon'

export type SkillCategoryId =
  | 'frontend'
  | 'backend'
  | 'ai-ml'
  | 'devops'

export interface SkillCategory {
  id: SkillCategoryId
  /** Localized title shown above the icon grid. */
  title: { es: string; en: string }
  /** Short label shown in the category wheel. */
  wheelLabel: { es: string; en: string }
  /** One-line description used as a small caption under the title. */
  caption: { es: string; en: string }
  /** Narrative explanation of how these tools fit into the workflow. */
  narrative: { es: string; en: string }
  /** Tech IDs that belong to this category — drives the icon grid. */
  skills: TechId[]
  /** Featured / star skill for this category — gets the main accent treatment. */
  highlight?: TechId
}

// Categorías inspiradas en mi stack real (los repos que tengo en GitHub) +
// las herramientas de IA con las que trabajo a diario.
export const SKILL_CATEGORIES: SkillCategory[] = [
  {
    id: 'frontend',
    title: { es: 'Frontend', en: 'Frontend' },
    wheelLabel: { es: 'Frontend', en: 'Frontend' },
    caption: {
      es: 'Interfaces rápidas, accesibles y con personalidad.',
      en: 'Fast, accessible interfaces with character.',
    },
    narrative: {
      es: 'React 19 + TypeScript + Tailwind v4 es mi tridente para construir SPA y PWAs con animaciones fluidas, y ahora llevo ese mismo stack al desarrollo móvil con React Native. Uso Next.js cuando necesito SSR y Vite cuando quiero velocidad pura de desarrollo. Cada componente nace con accesibilidad y diseño responsive en mente.',
      en: 'React 19 + TypeScript + Tailwind v4 is my trident for building SPAs and PWAs with fluid animations, and I now bring that same stack to mobile development with React Native. I reach for Next.js when I need SSR and Vite when I want pure development speed. Every component is born with accessibility and responsive design in mind.',
    },
    skills: ['react', 'react-native', 'next', 'ts', 'js', 'tailwind', 'vite', 'html5', 'css3'],
    highlight: 'react',
  },
  {
    id: 'backend',
    title: { es: 'Backend & Bases de datos', en: 'Backend & Databases' },
    wheelLabel: { es: 'Backend', en: 'Backend' },
    caption: {
      es: 'APIs robustas, modelado de datos y persistencia.',
      en: 'Robust APIs, data modeling and persistence.',
    },
    narrative: {
      es: 'Python + FastAPI y Node.js para APIs de alto rendimiento. PostgreSQL como base relacional de confianza, MongoDB cuando el modelo pide documentos y Firebase para prototipos rápidos.',
      en: 'Python + FastAPI and Node.js for high-performance APIs. PostgreSQL as my trusted relational base, MongoDB when the model calls for documents, and Firebase for rapid prototypes.',
    },
    skills: ['python', 'node', 'fastapi', 'postgres', 'sqlite', 'mongodb', 'firebase'],
    highlight: 'python',
  },
  {
    id: 'ai-ml',
    title: { es: 'Inteligencia Artificial', en: 'Artificial Intelligence' },
    wheelLabel: { es: 'IA & ML', en: 'IA & ML' },
    caption: {
      es: 'LLMs en producción, machine learning y desarrollo con agentes.',
      en: 'Production LLMs, machine learning and agent-powered development.',
    },
    narrative: {
      es: 'Claude Code y Antigravity son mis pair programmers diarios. Gemini y OpenAI para features con NLP en producción, y OpenCV y TensorFlow para visión y machine learning. El desarrollo con agentes cambió mi velocidad de iteración.',
      en: 'Claude Code and Antigravity are my daily pair programmers. Gemini and OpenAI for production NLP features, and OpenCV and TensorFlow for vision and machine learning. Agent-powered development changed my iteration speed.',
    },
    skills: ['claude-code', 'antigravity', 'openclaw', 'gemini', 'openai', 'opencv', 'tensorflow', 'pandas', 'numpy'],
    highlight: 'claude-code',
  },
  {
    id: 'devops',
    title: { es: 'DevOps y herramientas', en: 'DevOps & Tooling' },
    wheelLabel: { es: 'DevOps & Tools', en: 'DevOps & Tools' },
    caption: {
      es: 'Containers, despliegues y flujo diario.',
      en: 'Containers, deployments and daily workflow.',
    },
    narrative: {
      es: 'Docker para entornos reproducibles, AWS para infraestructura en la nube y GitHub Actions para CI/CD sin fricción. Cloudflare protege y acelera todo lo que construyo.',
      en: 'Docker for reproducible environments, AWS for cloud infrastructure, and GitHub Actions for frictionless CI/CD. Cloudflare protects and accelerates everything I build.',
    },
    skills: ['github', 'git', 'docker', 'linux', 'cloudflare', 'aws'],
    highlight: 'github',
  },
]
