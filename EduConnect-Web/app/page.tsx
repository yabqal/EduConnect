import DownloadApp from "../components/DownloadApp";
import EthiopiaNeed from "../components/EthiopiaNeed";
import FeatureTabs from "../components/FeatureTabs";
import Hero from "../components/Hero";
import HowItWorks from "../components/HowItWorks";
import Pillars from "../components/Pillars";

export default function HomePage() {
  return (
    <>
      <Hero />
      <Pillars />
      <FeatureTabs />
      <HowItWorks />
      <EthiopiaNeed />
      <DownloadApp />
    </>
  );
}
