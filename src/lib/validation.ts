import { z } from "zod";
import {
  MAX_MESSAGE_CHARS,
  MAX_MESSAGE_WORDS,
  MAX_RECIPIENT_NAME_LENGTH,
  MAX_SENDER_NAME_LENGTH,
  MAX_TITLE_LENGTH,
} from "./constants";

/**
 * Strips null bytes and non-printable control characters while preserving newlines and tabs.
 */
export function sanitizeText(input: string): string {
  return input
    .replace(/\u0000/g, "")
    .replace(/[\u0001-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export const SLUG_REGEX = /^[a-z0-9-]{4,64}$/;

export const createCollectionSchema = z.object({
  recipientName: z
    .string()
    .transform(sanitizeText)
    .refine((val) => val.length >= 1, "Please enter a name for the capsule.")
    .refine(
      (val) => val.length <= MAX_RECIPIENT_NAME_LENGTH,
      `Name must be ${MAX_RECIPIENT_NAME_LENGTH} characters or fewer.`
    ),
  website: z.string().optional(), // honeypot
});

export const createMessageSchema = z
  .object({
    senderName: z
      .string()
      .optional()
      .default("")
      .transform(sanitizeText),
    isAnonymous: z.boolean().default(false),
    messageTitle: z
      .string()
      .optional()
      .default("")
      .transform(sanitizeText)
      .refine(
        (val) => val.length <= MAX_TITLE_LENGTH,
        `Title must be ${MAX_TITLE_LENGTH} characters or fewer.`
      ),
    messageContent: z
      .string()
      .transform(sanitizeText)
      .refine((val) => val.length >= 1, "Please write a message before submitting.")
      .refine(
        (val) => val.length <= MAX_MESSAGE_CHARS,
        `Message exceeds the maximum character limit (${MAX_MESSAGE_CHARS.toLocaleString()}).`
      )
      .refine(
        (val) => countWords(val) <= MAX_MESSAGE_WORDS,
        `Message must be ${MAX_MESSAGE_WORDS.toLocaleString()} words or fewer.`
      ),
    idempotencyKey: z.string().max(100).optional(),
    website: z.string().optional(), // honeypot
  })
  .superRefine((data, ctx) => {
    if (!data.isAnonymous) {
      if (data.senderName.length < 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["senderName"],
          message: "Please enter your name or choose to send anonymously.",
        });
      } else if (data.senderName.length > MAX_SENDER_NAME_LENGTH) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["senderName"],
          message: `Your name must be ${MAX_SENDER_NAME_LENGTH} characters or fewer.`,
        });
      }
    }
  });
