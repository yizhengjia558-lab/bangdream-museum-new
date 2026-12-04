import type { Metadata } from "next";
import { GachaPageView } from "@/components/gacha/GachaPageView";

export const metadata: Metadata = {
  title: "模拟十连抽卡 — BanG Dream! Digital Museum",
  description: "BanG Dream! Girls Band Party! 模拟单抽与十连抽卡，体验手游荧光棒出货演出。",
};

export default function GachaPage() {
  return <GachaPageView />;
}
