import { HeroSection } from "@/components/sections/HeroSection";
import { HowItWorksSection } from "@/components/sections/HowItWorksSection";
import { PlainEnglishIntakeSection } from "@/components/sections/PlainEnglishIntakeSection";
import { WorkloadOptimizerSection } from "@/components/workload/WorkloadOptimizerSection";

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <WorkloadOptimizerSection />
      <PlainEnglishIntakeSection />
      <HowItWorksSection />
    </>
  );
}
