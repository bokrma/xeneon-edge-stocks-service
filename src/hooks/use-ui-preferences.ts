"use client";

import { useCallback, useEffect, useState } from "react";

const SIMPLE_VIEW_STORAGE_KEY = "xeneon-simple-view";
const PRIVACY_MODE_STORAGE_KEY = "xeneon-privacy-mode";

function readStoredBoolean(key: string, fallback: boolean) {
  if (typeof window === "undefined") {
    return fallback;
  }

  const storedValue = window.localStorage.getItem(key);
  if (storedValue === null) {
    return fallback;
  }

  return storedValue === "true";
}

function useStoredBoolean(key: string, fallback: boolean) {
  const [value, setValue] = useState(fallback);

  useEffect(() => {
    setValue(readStoredBoolean(key, fallback));
  }, [fallback, key]);

  const updateValue = useCallback(
    (nextValue: boolean | ((currentValue: boolean) => boolean)) => {
      setValue((currentValue) => {
        const resolvedValue =
          typeof nextValue === "function" ? nextValue(currentValue) : nextValue;

        try {
          window.localStorage.setItem(key, String(resolvedValue));
        } catch {
          // Ignore storage failures and keep the in-memory value.
        }

        return resolvedValue;
      });
    },
    [key],
  );

  return [value, updateValue] as const;
}

export function useUiPreferences() {
  const [simpleView, setSimpleView] = useStoredBoolean(SIMPLE_VIEW_STORAGE_KEY, false);
  const [privacyMode, setPrivacyMode] = useStoredBoolean(PRIVACY_MODE_STORAGE_KEY, false);

  return {
    simpleView,
    setSimpleView,
    privacyMode,
    setPrivacyMode,
  };
}
