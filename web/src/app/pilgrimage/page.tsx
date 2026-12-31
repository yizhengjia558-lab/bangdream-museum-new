import type { Metadata } from "next";
import { PilgrimagePageView } from "@/components/pilgrimage/PilgrimagePageView";

export const metadata: Metadata = {
  title: "圣地巡礼地图 — BanG Dream! Digital Museum",
  description: "Tokyo real-life BanG Dream! pilgrimage landmarks across Ikebukuro, Waseda, Shimokitazawa, and Budokan.",
};

export default function PilgrimagePage() {
  return <PilgrimagePageView />;
}
