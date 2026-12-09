"use client";

import { useState, useTransition, type FormEvent } from "react";
import { z } from "zod";
import { toErrorMessage } from "@/lib/api/client";

type FieldErrors = Partial<Record<string, string>>;

/**
 * Uncontrolled form handling: read FormData on submit, validate with a Zod
 * schema, then run `onValid` inside a transition.
 *
 * Fields keep their values on error because nothing resets them, unlike
 * a `<form action>`, which React clears after each submission.
 */
export function useZodForm<Schema extends z.ZodType<unknown, Record<string, unknown>>>(
  schema: Schema,
  onValid: (data: z.output<Schema>) => Promise<void>,
) {
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const parsed = schema.safeParse(values);

    if (!parsed.success) {
      const { fieldErrors: errors } = z.flattenError(parsed.error);
      setFieldErrors(
        Object.fromEntries(
          Object.entries(errors).map(([key, messages]) => [key, (messages as string[])[0]]),
        ),
      );
      // Move focus to the first invalid field.
      const firstInvalid = Object.keys(errors)[0];
      if (firstInvalid) {
        (event.currentTarget.elements.namedItem(firstInvalid) as HTMLElement | null)?.focus();
      }
      return;
    }

    setFieldErrors({});
    setFormError(null);
    startTransition(async () => {
      try {
        await onValid(parsed.data);
      } catch (error) {
        setFormError(toErrorMessage(error));
      }
    });
  }

  /** Clear a field's error as soon as the user edits it. Attach to the form's onChange. */
  function handleChange(event: FormEvent<HTMLFormElement>) {
    const name = (event.target as HTMLInputElement).name;
    if (name && fieldErrors[name]) {
      setFieldErrors((previous) => {
        const next = { ...previous };
        delete next[name];
        return next;
      });
    }
  }

  return { fieldErrors, formError, setFormError, pending, handleSubmit, handleChange };
}
