import { CallToAction } from "@/components/landing/CallToAction";
import { Features } from "@/components/landing/Features";
import { Hero } from "@/components/landing/Hero";
import { Investors } from "@/components/landing/Investors";
import { Markets } from "@/components/landing/Markets";
import { MoveMoney } from "@/components/landing/MoveMoney";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteNav } from "@/components/landing/SiteNav";

export default function Home() {
  return (
    <>
      <SiteNav />
      <main>
        <Hero />
        <MoveMoney />
        <Features />
        <Markets />
        <Investors />
        <CallToAction />
      </main>
      <SiteFooter />
    </>
  );
}
