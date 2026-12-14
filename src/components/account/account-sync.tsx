"use client";

import { useEffect } from "react";

import { confirmSignedIn, resumeSync } from "./account-store";

/**
 * Mounted once in the shop layout: resumes syncing on devices that were signed
 * in. With `justSignedIn` (account pages, which know the session is real),
 * also signs this device in the first time, e.g. after returning from Google.
 */
export function AccountSync({ justSignedIn = false }: { justSignedIn?: boolean }) {
  useEffect(() => {
    if (justSignedIn) confirmSignedIn();
    else resumeSync();
  }, [justSignedIn]);
  return null;
}
