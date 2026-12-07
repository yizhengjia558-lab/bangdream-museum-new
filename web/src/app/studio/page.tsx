import type { Metadata } from "next";
import { StageStudioPageView } from "@/components/studio/StageStudioPageView";

export const metadata: Metadata = {
  title: "5人舞台合影工坊 · BanG Dream! 数字角色博物馆",
  description: "把 5 位 BanG Dream! 角色放到同一个舞台，支持每人独立切换 Live2D 与编成同款 Q 版小人，自由换装排版并一键导出高清合影。",
};

export default function StudioPage() {
  return <StageStudioPageView />;
}
