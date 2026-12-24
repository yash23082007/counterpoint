import { useState, useEffect } from "react";
import type { User } from "../types";

interface DraftData {
  topic: string;
  options: string;
  mindChanger: string;
  context: string;
  weights: Record<string, number>;
}

const DRAFT_KEY_PREFIX = "counterpoint-draft-";

export function useDraft(user: User | null) {
  const draftKey = user ? `${DRAFT_KEY_PREFIX}${user.id}` : null;

  const [draft, setDraftState] = useState<DraftData>(() => {
    if (!draftKey) return getEmptyDraft();
    
    try {
      const saved = sessionStorage.getItem(draftKey);
      if (!saved) return getEmptyDraft();
      return JSON.parse(saved);
    } catch {
      return getEmptyDraft();
    }
  });

  const saveDraft = (data: Partial<DraftData>) => {
    setDraftState((prev) => {
      const updated = { ...prev, ...data };
      if (draftKey) {
        sessionStorage.setItem(draftKey, JSON.stringify(updated));
      }
      return updated;
    });
  };

  const clearDraft = () => {
    setDraftState(getEmptyDraft());
    if (draftKey) {
      sessionStorage.removeItem(draftKey);
    }
  };

  useEffect(() => {
    if (!draftKey) return;
    
    const saved = sessionStorage.getItem(draftKey);
    if (saved) {
      try {
        setDraftState(JSON.parse(saved));
      } catch {
        setDraftState(getEmptyDraft());
      }
    }
  }, [draftKey]);

  return { draft, saveDraft, clearDraft };
}

function getEmptyDraft(): DraftData {
  return {
    topic: "",
    options: "",
    mindChanger: "",
    context: "",
    weights: {},
  };
}
