"use client";

import { useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { config } from "@/lib/config";
import { tokenStore } from "@/lib/auth/token-store";

/**
 * Live driver/rider positions over the backend's Socket.IO server — the web
 * version of the app's LocationSocketClient. One shared connection; each
 * screen joins its job's room and leaves it on unmount.
 */

export type TrackingJob = "ride" | "parcel";

export interface LiveLocation {
  latitude: number;
  longitude: number;
  heading: number | null;
  distanceMeters?: number;
  etaSeconds?: number;
  sequence?: number;
  updatedAt: string;
}

const LOCATION_EVENT: Record<TrackingJob, string> = {
  ride: "ride_location",
  parcel: "parcel_location",
};

let socket: Socket | null = null;
let users = 0;

function acquire(): Socket | null {
  if (!tokenStore.get()) return null;
  users += 1;
  if (!socket) {
    socket = io(config.apiBaseUrl, {
      path: "/socket.io",
      transports: ["websocket"],
      // A function, so every reconnect sends the current token.
      auth: (cb) => cb({ token: tokenStore.get() }),
      reconnection: true,
    });
  }
  return socket;
}

function release() {
  users = Math.max(0, users - 1);
  if (users === 0 && socket) {
    socket.disconnect();
    socket = null;
  }
}

/**
 * Joins `join_{job}_room` and returns the latest position. `onChange` runs
 * when the server says the job changed (and after every reconnect), so the
 * screen can refetch over REST.
 */
export function useLiveTracking(
  job: TrackingJob,
  jobId: string | null,
  { enabled = true, onChange }: { enabled?: boolean; onChange?: () => void } = {},
) {
  const [location, setLocation] = useState<LiveLocation | null>(null);
  const [connected, setConnected] = useState(false);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!jobId || !enabled) return;
    const s = acquire();
    if (!s) return;
    const idKey = `${job}Id`;
    let lastSequence: number | undefined;

    const join = () => {
      setConnected(true);
      s.emit(`join_${job}_room`, { [idKey]: jobId });
      onChangeRef.current?.();
    };
    const onDisconnect = () => setConnected(false);
    const onLocation = (data: Partial<LiveLocation> & { jobId?: string; rideId?: string; parcelId?: string }) => {
      if (typeof data?.latitude !== "number" || typeof data?.longitude !== "number") return;
      const forJob = data.jobId ?? data.rideId ?? data.parcelId;
      if (forJob && forJob !== jobId) return;
      // Updates are "volatile" and can arrive out of order.
      if (data.sequence !== undefined && lastSequence !== undefined && data.sequence <= lastSequence) return;
      lastSequence = data.sequence ?? lastSequence;
      setLocation({
        latitude: data.latitude,
        longitude: data.longitude,
        heading: data.heading ?? null,
        distanceMeters: data.distanceMeters,
        etaSeconds: data.etaSeconds,
        sequence: data.sequence,
        updatedAt: data.updatedAt ?? new Date().toISOString(),
      });
    };
    const onJobUpdate = (data: { rideId?: string; parcelId?: string; ride?: { id?: string }; referenceId?: string }) => {
      const id = data?.rideId ?? data?.parcelId ?? data?.ride?.id ?? data?.referenceId;
      if (!id || id === jobId) onChangeRef.current?.();
    };

    const updateEvent = job === "ride" ? "ride_update" : "parcel_update";
    s.on("connect", join);
    s.on("disconnect", onDisconnect);
    s.on(LOCATION_EVENT[job], onLocation);
    s.on(updateEvent, onJobUpdate);
    s.on("notification", onJobUpdate);
    if (s.connected) join();

    return () => {
      s.off("connect", join);
      s.off("disconnect", onDisconnect);
      s.off(LOCATION_EVENT[job], onLocation);
      s.off(updateEvent, onJobUpdate);
      s.off("notification", onJobUpdate);
      if (s.connected) s.emit(`leave_${job}_room`, { [idKey]: jobId });
      release();
    };
  }, [job, jobId, enabled]);

  return { location, connected };
}
