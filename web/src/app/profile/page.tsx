import type { Metadata } from "next";
import { ProfileCardPageView } from "@/components/profile/ProfileCardPageView";

export const metadata: Metadata = {
  title: "我的邦邦名片 · BanG Dream! 数字角色博物馆",
  description: "生成横版 / 竖版高清邦邦应援名片 PNG，并支持全站收藏、编成、抽卡记录一键备份与恢复。",
};

export default function ProfilePage() {
  return <ProfileCardPageView />;
}
