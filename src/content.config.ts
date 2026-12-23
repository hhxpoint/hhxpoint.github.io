import { defineCollection, z } from 'astro:content'
import { glob } from 'astro/loaders'

const writing = defineCollection({
  loader: glob({ base: './src/content/writing', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    category: z.string(),
    tags: z.array(z.string()).default([]),
    featured: z.boolean().default(false),
    legacy: z.boolean().default(false),
    repostFrom: z.string().url().optional(),
    repostAuthor: z.string().optional(),
    draft: z.boolean().default(false)
  })
})

export const collections = { writing }
