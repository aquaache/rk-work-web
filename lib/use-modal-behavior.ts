"use client";

import { useEffect, useRef, type RefObject } from "react";

let activeScrollLocks = 0;
let savedBodyOverflow = "";

interface UseModalBehaviorOptions {
  isOpen: boolean;
  onClose: () => void;
  initialFocusRef?: RefObject<HTMLElement | null>;
}

/**
 * Shared modal/drawer behavior:
 * - Reference-counted body scroll lock (safe for stacked overlays)
 * - Escape key dismissal
 * - Optional initial focus target & focus restoration on close
 */
export function useModalBehavior({
  isOpen,
  onClose,
  initialFocusRef,
}: UseModalBehaviorOptions) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;

    const previousActive =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    if (activeScrollLocks === 0) {
      savedBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    activeScrollLocks += 1;

    let focusTimer: number | undefined;
    if (initialFocusRef) {
      focusTimer = window.setTimeout(() => {
        initialFocusRef.current?.focus();
      }, 20);
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      if (focusTimer !== undefined) {
        window.clearTimeout(focusTimer);
      }
      window.removeEventListener("keydown", handleKeyDown);

      activeScrollLocks = Math.max(0, activeScrollLocks - 1);
      if (activeScrollLocks === 0) {
        document.body.style.overflow = savedBodyOverflow;
      }

      if (previousActive && typeof previousActive.focus === "function") {
        previousActive.focus();
      }
    };
  }, [isOpen, initialFocusRef]);
}
