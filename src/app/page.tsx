import { HeroSection } from "@/components/sections/HeroSection";
import { HowItWorksSection } from "@/components/sections/HowItWorksSection";
import { OptimizerWorkspace } from "@/components/workload/OptimizerWorkspace";

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <OptimizerWorkspace />
      <HowItWorksSection />
    </>
  );
}
