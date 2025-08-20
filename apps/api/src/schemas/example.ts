// Example local API schema (prefer sharing via @repo/schemas when useful)
// import { z } from 'zod';
//
// // When a schema is specific to this API and not reused elsewhere,
// // it can live here. For cross-app reuse, place it in packages/schemas
// // and import from '@repo/schemas'.
//
// export const CreateWidgetInputSchema = z.object({
//   name: z.string().min(1).max(128),
//   description: z.string().max(1024).optional(),
//   // Example of branded ID if needed
//   // ownerId: z.string().uuid().brand<'UserId'>(),
// });
//
// export type CreateWidgetInput = z.infer<typeof CreateWidgetInputSchema>;
//
// export const WidgetResponseSchema = z.object({
//   id: z.string().uuid(),
//   name: z.string(),
//   description: z.string().nullable(),
//   createdAt: z.string(), // ISO timestamp
// });
//
// export type WidgetResponse = z.infer<typeof WidgetResponseSchema>;
