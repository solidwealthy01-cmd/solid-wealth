"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

/** Returns `false` during SSR/hydration and `true` on the client. */
export function useMounted(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}
