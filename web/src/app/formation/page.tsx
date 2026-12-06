import type { Metadata } from "next";
import { FormationPageView } from "@/components/formation/FormationPageView";

export const metadata: Metadata = {
  title: "乐队编成 & 应援名片 — BanG Dream! Museum",
  description: "还原邦邦手游乐队编成界面，自由跨团组合 5 人梦幻乐队并一键导出高清应援名片",
};

export default function FormationPage() {
  return <FormationPageView />;
}
