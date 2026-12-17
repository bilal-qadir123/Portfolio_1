import { Loader } from "@/components/story/Loader";
import { Hero } from "@/components/story/chapters/Hero";
import { Hello } from "@/components/story/chapters/Hello";
import { Pinboard } from "@/components/story/chapters/Pinboard";
import { Breath } from "@/components/story/chapters/Breath";
import { QuietLuxury } from "@/components/story/chapters/QuietLuxury";
import { Complete } from "@/components/story/chapters/Complete";
import { BeforeBirth } from "@/components/story/chapters/BeforeBirth";
import { Pour } from "@/components/story/chapters/Pour";
import { Velvet } from "@/components/story/chapters/Velvet";
import { Runway } from "@/components/story/chapters/Runway";
import { Clickbait } from "@/components/story/chapters/Clickbait";
import { AlterEgo } from "@/components/story/chapters/AlterEgo";
import { Moonwalk } from "@/components/story/chapters/Moonwalk";
import { CaughtUp } from "@/components/story/chapters/CaughtUp";
import { ViewerOverlay } from "@/components/viewer/ViewerOverlay";
import { GLRoot } from "@/components/gl/GLRoot";
import "./story.css";
import "./viewer.css";

export default function Home() {
  return (
    <>
      <noscript>
        <style>{`.loader{display:none!important}`}</style>
      </noscript>
      <GLRoot />
      <Loader />
      <main id="story">
        <Hero />
        <Hello />
        <Pinboard />
        <Breath />
        <QuietLuxury />
        <Complete />
        <BeforeBirth />
        <Pour />
        <Velvet />
        <Runway />
        <Clickbait />
        <AlterEgo />
        <Moonwalk />
        <CaughtUp />
      </main>
      <ViewerOverlay />
    </>
  );
}
