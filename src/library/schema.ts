import { z } from 'zod'

const posterSchema = z.object({
  id: z.number().int().nonnegative(),
  title: z.string().min(1),
  year: z.number().int(),
  genres: z.array(z.string()),
  // TMDB poster path ("/abc.jpg"); null for test Posters, which are drawn from `id`.
  poster: z.string().nullable(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
})

export const libraryIndexSchema = z
  .object({
    source: z.string(),
    posters: z.array(posterSchema).min(1),
  })
  .refine((index) => new Set(index.posters.map((p) => p.id)).size === index.posters.length, {
    message: 'Poster ids must be unique',
    path: ['posters'],
  })

export type Poster = z.infer<typeof posterSchema>
export type LibraryIndex = z.infer<typeof libraryIndexSchema>
