"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Pencil } from "lucide-react";
import type { User } from "@/lib/api/auth";
import { usersApi } from "@/lib/api/users";
import { useAuth } from "@/lib/auth/auth-provider";
import { useZodForm } from "@/lib/use-zod-form";
import { profileSchema } from "@/lib/validation/auth";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/ChoiceCard";
import { TextField } from "@/components/ui/TextField";

/** Name and phone, read-only until "Edit". */
export function ProfileDetails({ user }: { user: User }) {
  const { refreshUser } = useAuth();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);

  const form = useZodForm(profileSchema, async (data) => {
    await usersApi.updateProfile(data);
    await refreshUser();
    void queryClient.invalidateQueries({ queryKey: ["me"] });
    setEditing(false);
    setSaved(true);
  });

  return (
    <Section
      title="Personal details"
      aside={
        !editing && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setEditing(true);
              setSaved(false);
            }}
          >
            <Pencil className="size-4" aria-hidden />
            Edit
          </Button>
        )
      }
    >
      {editing ? (
        <form onSubmit={form.handleSubmit} onChange={form.handleChange} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField
              label="First name"
              name="firstName"
              autoComplete="given-name"
              defaultValue={user.firstName}
              error={form.fieldErrors.firstName}
              required
            />
            <TextField
              label="Last name"
              name="lastName"
              autoComplete="family-name"
              defaultValue={user.lastName}
              error={form.fieldErrors.lastName}
              required
            />
          </div>
          <TextField
            label="Phone number"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            defaultValue={user.phone}
            placeholder="0803 123 4567"
            hint="Riders call this number about your orders and deliveries."
            error={form.fieldErrors.phone}
            required
          />
          {form.formError && <Alert tone="error">{form.formError}</Alert>}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={() => setEditing(false)} disabled={form.pending}>
              Cancel
            </Button>
            <Button type="submit" loading={form.pending}>
              Save changes
            </Button>
          </div>
        </form>
      ) : (
        <>
          <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <Detail label="First name" value={user.firstName} />
            <Detail label="Last name" value={user.lastName} />
            <Detail label="Phone number" value={user.phone || "Not set"} />
            <Detail label="Email" value={user.email} />
          </dl>
          {saved && (
            <Alert tone="success" className="mt-4">
              Your details are saved.
            </Alert>
          )}
        </>
      )}
    </Section>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-slate-500">{label}</dt>
      <dd className="mt-0.5 truncate font-medium text-ink">{value}</dd>
    </div>
  );
}
