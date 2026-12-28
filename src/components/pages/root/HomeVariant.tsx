"use client";

import Grid from "@/app/2/grid";
import AsciiTree from "@/app/3/AsciiTree";
import Landscape from "@/app/5/Landscape";
import SlimeMold from "@/app/6/slime-mold";
import Spirals from "@/app/7/Spirals";
import { useEffect, useState } from "react";

/* The five backgrounds, equally likely. */
const pieces = [
  <Grid key="grid" />,
  <AsciiTree key="tree" />,
  <Landscape key="landscape" />,
  <SlimeMold key="slime" />,
  <Spirals key="spirals" />,
];

/* Picked once when this script first runs in the browser, so the same art
   stays up until the page is reloaded: client-side navigation, hot reloads
   and refetches keep it. */
let picked: number | null = null;

export function HomePiece() {
  const [pick, setPick] = useState<number | null>(null);
  useEffect(() => {
    if (picked === null) picked = Math.floor(Math.random() * pieces.length);
    setPick(picked);
  }, []);
  return pick === null ? null : (pieces[pick] ?? null);
}
