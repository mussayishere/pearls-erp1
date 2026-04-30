"use client";

import { useEffect } from "react";

export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title + " | Pearls Education City";
  }, [title]);
}