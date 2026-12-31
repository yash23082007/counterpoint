import { useState, useEffect } from "react";
import type { User } from "../types";

const CRITERIA_KEY_PREFIX = "counterpoint-criteria-";
const DEFAULT_CRITERIA = [
  "Financial impact",
  "Career growth",
  "Lifestyle fit",
  "Risk and uncertainty",
];

export function useCriteria(user: User | null) {
  const criteriaKey = user ? `${CRITERIA_KEY_PREFIX}${user.id}` : null;

  const [criteria, setCriteriaState] = useState<string[]>(() => {
    if (!criteriaKey) return DEFAULT_CRITERIA;
    
    try {
      const saved = localStorage.getItem(criteriaKey);
      if (!saved) return DEFAULT_CRITERIA;
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_CRITERIA;
    } catch {
      return DEFAULT_CRITERIA;
    }
  });

  const setCriteria = (newCriteria: string[]) => {
    setCriteriaState(newCriteria);
    if (criteriaKey) {
      localStorage.setItem(criteriaKey, JSON.stringify(newCriteria));
    }
  };

  useEffect(() => {
    if (!criteriaKey) {
      setCriteriaState(DEFAULT_CRITERIA);
      return;
    }
    
    const saved = localStorage.getItem(criteriaKey);
    if (!saved) {
      setCriteriaState(DEFAULT_CRITERIA);
    } else {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCriteriaState(parsed);
        }
      } catch {
        setCriteriaState(DEFAULT_CRITERIA);
      }
    }
  }, [criteriaKey]);

  return { criteria, setCriteria };
}
