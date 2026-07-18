"use client";

import { useEffect, useState } from "react";
import { LegalConsentModal } from "@/components/LegalConsentModal";
import { LEGAL_CONSENT_STORAGE_KEY, LEGAL_CONSENT_VERSION } from "@/lib/legal";

export function LegalConsentGate() {
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LEGAL_CONSENT_STORAGE_KEY);
      if (saved !== LEGAL_CONSENT_VERSION) {
        setOpen(true);
      }
    } catch {
      setOpen(true);
    } finally {
      setReady(true);
    }
  }, []);

  const handleAgree = () => {
    try {
      window.localStorage.setItem(LEGAL_CONSENT_STORAGE_KEY, LEGAL_CONSENT_VERSION);
    } catch {
      // noop
    }
    setOpen(false);
  };

  if (!ready) return null;
  return <LegalConsentModal isOpen={open} onAgree={handleAgree} />;
}
