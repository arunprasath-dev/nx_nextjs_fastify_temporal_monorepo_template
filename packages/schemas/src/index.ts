import { z } from 'zod';

export const GreetInputSchema = z.object({ name: z.string().min(1) });
export type GreetInput = z.infer<typeof GreetInputSchema>;
