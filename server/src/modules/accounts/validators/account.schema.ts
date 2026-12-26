import { z } from "zod";
import { OTP } from "../../../config/constants";
import { timeZone, trimmed } from "../../../shared/utils/zod";

export const email = z.string().trim().toLowerCase().email("Enter a valid email address").max(254);
/** bcrypt reads only the first 72 bytes. */
const password = z.string().min(8, "Use at least 8 characters").max(72, "Use at most 72 characters");
const code = z
  .string()
  .trim()
  .regex(new RegExp(`^\\d{${OTP.digits}}$`), `Enter the ${OTP.digits}-digit code`);

export const registerSchema = z.object({ body: z.object({ fullName: trimmed(2, 120), email, password, timeZone: timeZone.optional() }) });
export const loginSchema = z.object({ body: z.object({ email, password: z.string().min(1, "Enter your password").max(200) }) });
export const googleSchema = z.object({ body: z.object({ credential: z.string().min(20).max(5000), timeZone: timeZone.optional() }) });
export const emailOnlySchema = z.object({ body: z.object({ email }) });
export const verifyEmailSchema = z.object({ body: z.object({ email, code }) });
export const resetPasswordSchema = z.object({ body: z.object({ email, code, password }) });
export const refreshSchema = z.object({ body: z.object({ refreshToken: z.string().min(20).max(2000) }) });

export const updateMeSchema = z.object({
  body: z.object({ fullName: trimmed(2, 120), timeZone, staleListDays: z.coerce.number().int().min(1).max(90) }).partial(),
});
const household = z.object({
  name: trimmed(2, 120),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, "Use a 3-letter currency code"),
});
export const createHouseholdSchema = z.object({ body: household });
export const updateHouseholdSchema = z.object({ body: household.partial() });
export const changePasswordSchema = z.object({ body: z.object({ currentPassword: z.string().max(200).optional(), password }) });
export const emptySchema = z.object({});

export type RegisterInput = z.infer<typeof registerSchema>["body"];
export type UpdateMeInput = z.infer<typeof updateMeSchema>["body"];
export type CreateHouseholdInput = z.infer<typeof createHouseholdSchema>["body"];
export type UpdateHouseholdInput = z.infer<typeof updateHouseholdSchema>["body"];
