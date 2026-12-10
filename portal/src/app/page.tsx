import Navbar from "@/components/layout/Navbar"
import Footer from "@/components/layout/Footer"
import HeroSection from "@/components/sections/HeroSection"
import NumbersBar from "@/components/sections/NumbersBar"
import Process from "@/components/sections/Process"
import Policy from "@/components/sections/Policy"
import ForYou from "@/components/sections/ForYou"
import TrainingPrograms from "@/components/sections/CDC"
import Recruiters from "@/components/sections/Recruiters"
import Advisory from "@/components/sections/Advisory"
import Guidance from "@/components/sections/Guidance"
import Testimonials from "@/components/sections/Testimonials"
import TrustStrip from "@/components/sections/TrustStrip"
import CTABand from "@/components/sections/CTABand"

export default function Home() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-brown-50 font-body text-foreground selection:bg-amber-500/20">
      <Navbar />
      <main>
        <HeroSection />
        <NumbersBar />
        <Process />
        <Policy />
        <ForYou />
        <TrainingPrograms />
        <Recruiters />
        <Advisory />
        <Guidance />
        <Testimonials />
        <TrustStrip />
        <CTABand />
      </main>
      <Footer />
    </div>
  )
}
