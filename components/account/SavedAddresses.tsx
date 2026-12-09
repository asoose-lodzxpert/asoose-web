"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Briefcase, Home, MapPin, Plus, Trash2 } from "lucide-react";
import { addressesApi, type Address } from "@/lib/api/addresses";
import { toErrorMessage } from "@/lib/api/client";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/ChoiceCard";
import { Dialog } from "@/components/ui/Dialog";
import { Skeleton } from "@/components/ui/Skeleton";
import { AddressDialog } from "@/components/checkout/AddressDialog";

const LABEL_ICON = { HOME: Home, WORK: Briefcase, OTHER: MapPin } as const;
const LABEL_TEXT = { HOME: "Home", WORK: "Work", OTHER: "Other" } as const;

export function SavedAddresses() {
  const queryClient = useQueryClient();
  const addresses = useQuery({
    queryKey: ["addresses"],
    queryFn: ({ signal }) => addressesApi.list(signal),
  });
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<Address | null>(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["addresses"] });

  const makeDefault = useMutation({
    mutationFn: (id: string) => addressesApi.setDefault(id),
    onSuccess: () => refresh(),
  });

  const list = addresses.data ?? [];

  return (
    <Section
      title="Saved addresses"
      aside={
        list.length > 0 && (
          <Button variant="ghost" size="sm" onClick={() => setAdding(true)}>
            <Plus className="size-4" aria-hidden />
            Add
          </Button>
        )
      }
    >
      {addresses.isPending ? (
        <Skeleton className="h-20 w-full rounded-2xl" />
      ) : addresses.isError ? (
        <Alert tone="error">{toErrorMessage(addresses.error)}</Alert>
      ) : list.length === 0 ? (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="flex w-full items-center gap-3 rounded-2xl border-2 border-dashed border-slate-200 p-4 text-left font-semibold text-brand-600 transition-colors hover:border-brand-300 hover:bg-brand-50/50"
        >
          <Plus className="size-5" aria-hidden />
          Add your first address
        </button>
      ) : (
        <ul className="divide-y divide-slate-100">
          {list.map((address) => {
            const Icon = LABEL_ICON[address.label];
            const busy = makeDefault.isPending && makeDefault.variables === address.id;
            return (
              <li key={address.id} className="flex items-start gap-3 py-4 first:pt-0 last:pb-0">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600">
                  <Icon className="size-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                    {LABEL_TEXT[address.label]}
                    {address.isDefault && (
                      <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">
                        Default
                      </span>
                    )}
                    {!address.serviceAvailable && (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">
                        Outside delivery area
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 text-sm text-slate-600">
                    {[address.apartment, address.street].filter(Boolean).join(", ")}
                  </p>
                  {address.instructions && <p className="text-sm text-slate-500">{address.instructions}</p>}
                  {!address.isDefault && (
                    <button
                      type="button"
                      onClick={() => makeDefault.mutate(address.id)}
                      disabled={makeDefault.isPending}
                      className="mt-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700 disabled:opacity-60"
                    >
                      {busy ? "Saving…" : "Set as default"}
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setDeleting(address)}
                  aria-label={`Delete ${LABEL_TEXT[address.label].toLowerCase()} address`}
                  className="grid size-9 shrink-0 place-items-center rounded-full text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {makeDefault.isError && (
        <Alert tone="error" className="mt-4">
          {toErrorMessage(makeDefault.error)}
        </Alert>
      )}

      <AddressDialog
        open={adding}
        onClose={() => setAdding(false)}
        onCreated={() => {
          setAdding(false);
          void refresh();
        }}
      />
      <DeleteAddressDialog
        address={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={() => {
          setDeleting(null);
          void refresh();
        }}
      />
    </Section>
  );
}

function DeleteAddressDialog({
  address,
  onClose,
  onDeleted,
}: {
  address: Address | null;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const remove = useMutation({
    mutationFn: (id: string) => addressesApi.remove(id),
    onSuccess: onDeleted,
  });

  return (
    <Dialog open={address !== null} onClose={onClose} labelledBy="delete-address-title">
      {address && (
        <div className="p-6">
          <h2 id="delete-address-title" className="text-lg font-bold text-ink">
            Delete this address?
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            {[address.apartment, address.street].filter(Boolean).join(", ")}
          </p>
          {remove.isError && (
            <Alert tone="error" className="mt-4">
              {toErrorMessage(remove.error)}
            </Alert>
          )}
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={onClose} disabled={remove.isPending}>
              Keep it
            </Button>
            <Button
              className="bg-red-600 shadow-red-600/30 hover:bg-red-700"
              onClick={() => remove.mutate(address.id)}
              loading={remove.isPending}
            >
              Delete
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
