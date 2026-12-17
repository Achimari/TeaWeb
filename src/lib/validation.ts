import { z } from 'zod';
import { PRESETS } from './timer.ts';
// A display name only: letters in any script, numbers, spaces and a little punctuation. No markup, no control characters.
const NAME = /^[\p{L}\p{M}\p{N} .'’_-]+$/u;
// The lengths the forms allow, the server accepts and the hints promise.
export const FIELD = { username: { min: 3, max: 20 }, name: { min: 2, max: 24 }, password: { min: 10, max: 128 }, adminKey: { max: 256 } } as const;
export const displayNameSchema = z.string()
  .refine((value) => !/[\p{Cc}\p{Cf}]/u.test(value), 'Use letters, numbers and spaces.')
  .transform((value) => value.trim().replace(/\s+/g, ' '))
  .pipe(z.string().min(FIELD.name.min, `Use at least ${FIELD.name.min} characters.`).max(FIELD.name.max, `Use ${FIELD.name.max} characters or fewer.`).regex(NAME, 'Use letters, numbers and spaces.'));

// Starting the shared timer: a preset tea (its time is fixed) or a custom time from 1 second to 60 minutes.
// The label every visitor sees comes from this list, never from free text.
const TEAS = PRESETS.map((p) => p.label) as [string, ...string[]];
export const timerStartSchema = z.union([
  z.object({ tea: z.enum(TEAS) }).strict().transform(({ tea }) => ({ label: tea, durationMs: PRESETS.find((p) => p.label === tea)!.minutes * 60_000 })),
  z.object({ tea: z.literal('Custom'), durationMs: z.number().int().min(1_000).max(3_600_000) }).strict().transform(({ durationMs }) => ({ label: 'Custom', durationMs })),
]);
export const timerStopSchema = z.object({ version: z.number().int().min(0) }).strict();

// Member accounts. The username is folded to lower case, so one name is one person; a password is taken as typed.
const usernameSchema = z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,20}$/, 'Use 3 to 20 letters (a–z), numbers or underscores.');
export const registrationSchema = z.object({
  username: usernameSchema, name: displayNameSchema,
  password: z.string().min(FIELD.password.min, `Use at least ${FIELD.password.min} characters.`).max(FIELD.password.max, `Use ${FIELD.password.max} characters or fewer.`),
}).strict();
export const credentialsSchema = z.object({ username: usernameSchema, password: z.string().min(1, 'Enter your password.').max(FIELD.password.max, `Use ${FIELD.password.max} characters or fewer.`) }).strict();
export const adminKeySchema = z.object({ key: z.string().trim().min(1).max(FIELD.adminKey.max) }).strict();
export type Registration = z.infer<typeof registrationSchema>;
export type Credentials = z.infer<typeof credentialsSchema>;
