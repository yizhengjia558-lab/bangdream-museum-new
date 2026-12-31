import type { Metadata } from "next";
import { getCharacterSummaries } from "@/lib/data-server";
import { RelationsPageView } from "@/components/relations/RelationsPageView";

export const metadata: Metadata = {
  title: "人物关系图（相関図） — BanG Dream! Digital Museum",
  description: "Interactive cross-band character relationship map for BanG Dream! Girls Band Party!",
};

export default function RelationsPage() {
  const characters = getCharacterSummaries();
  return <RelationsPageView characters={characters} />;
}
