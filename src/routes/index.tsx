import { createFileRoute } from "@tanstack/react-router";
import Parkour from "@/game/Parkour";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NIGHTHOP — 夜を駆ける2Dパルクール" },
      {
        name: "description",
        content:
          "二段ジャンプとダッシュで街の屋根を駆け抜ける、ブラウザで遊べる2Dパルクールゲーム。3つのステージに挑戦しよう。",
      },
      { property: "og:title", content: "NIGHTHOP — 夜を駆ける2Dパルクール" },
      {
        property: "og:description",
        content: "跳んで、走って、もう一度。あなたのリズムで、街の向こうへ。",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Parkour,
});
