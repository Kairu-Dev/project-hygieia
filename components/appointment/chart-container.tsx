import { getVitalSignData } from "@/utils/services/medical";
import { SpO2ThresholdChart } from "@/components/clinical/spo2-threshold-chart";
import BloodPressureChart from "./blood-pressure-chart";
import { HeartRateChart } from "./heart-rate-chart";

export default async function ChartContainer({ id }: { id: string }) {
  const {
    data,
    average,
    heartRateData,
    averageHeartRate,
    spo2Data,
    averageSpO2,
  } = await getVitalSignData(id.toString());

  return (
    <div className="space-y-6">
      <BloodPressureChart data={data} average={average} />
      <HeartRateChart data={heartRateData} average={averageHeartRate} />
      <SpO2ThresholdChart data={spo2Data} average={averageSpO2} />
    </div>
  );
}
