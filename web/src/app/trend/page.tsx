import { getTrend } from "@/lib/data";
import TrendView from "@/components/TrendView";

export default async function TrendPage() {
  const trend = await getTrend();
  return <TrendView trend={trend} />;
}
