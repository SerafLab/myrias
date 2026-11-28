import { z } from 'zod'

const posterSchema = z.object({
  id: z.number().int().nonnegative(),
  title: z.object({ ru: z.string().min(1), en: z.string().min(1) }),
  year: z.number().int(),
  /** TMDB genre ids. */
  genres: z.array(z.number().int()),
  /** TMDB poster path, e.g. "/yQvGrMoipbRoddT0ZR8tPoR7NfX.jpg". */
  poster: z.string().regex(/^\/[\w-]+\.(jpg|png)$/),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
})

export const libraryIndexSchema = z
  .object({
    source: z.string(),
    generatedAt: z.string().optional(),
    posters: z.array(posterSchema).min(1),
  })
  .refine((index) => new Set(index.posters.map((p) => p.id)).size === index.posters.length, {
    message: 'Poster ids must be unique',
    path: ['posters'],
  })

export type Poster = z.infer<typeof posterSchema>
export type LibraryIndex = z.infer<typeof libraryIndexSchema>
