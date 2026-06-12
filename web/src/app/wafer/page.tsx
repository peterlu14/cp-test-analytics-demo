import { getWaferMaps } from "@/lib/data";
import WaferView from "@/components/WaferView";

export default async function WaferPage() {
  const data = await getWaferMaps();
  return <WaferView data={data} />;
}
