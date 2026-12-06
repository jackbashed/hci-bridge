import {useEffect,useRef} from "react";

const tutorialKey = "bridge-tutorial-v1";

export const tutorialSteps = [
  {
    view: "library", target: "research-filters",
    title: "Find studies that fit",
    copy: "Narrow the research library by topic, year, or patient population. Start with evidence that fits the people and setting you work with.",
  },
  {
    view: "library", target: "study-contact",
    title: "Ask about a study",
    copy: "The study brief shows who was studied and what the findings can support. Connect with Researcher shows contact options for that paper.",
  },
  {
    view: "matching", target: "partner-fit",
    title: "Find a partner who can help",
    copy: "See what a partner can offer and what still needs confirming, such as weekend staffing, before you reach out.",
  },
  {
    view: "asks", target: "post-request",
    title: "Ask for specific help",
    copy: "Need a pilot site, recruitment help, or expertise? Post what your team needs and what you can offer so the right people can respond.",
  },
] as const;

export function shouldOfferTutorial() {
  if (!window.matchMedia("(max-width: 680px), (hover: none) and (pointer: coarse)").matches) return false;
  try {
    return localStorage.getItem(tutorialKey) !== "seen";
  } catch {
    return true;
  }
}

export function rememberTutorial() {
  try {
    localStorage.setItem(tutorialKey, "seen");
  } catch {
    // The visitor can still use the site if the browser blocks storage.
  }
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

export function Tutorial({stage,advance,back,skip}: {
  stage: "welcome" | number;
  advance: () => void;
  back: () => void;
  skip: () => void;
}) {
  const overlayRef = useRef<HTMLDialogElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const step = typeof stage === "number" ? tutorialSteps[stage] : undefined;
  const isLast = stage === tutorialSteps.length - 1;

  useEffect(() => {
    const overlay = overlayRef.current;
    const card = cardRef.current;
    if (!overlay || !card) return;
    const viewport = window.visualViewport;
    const margin = 14;
    const gutter = 14;
    let anchor: HTMLElement | null = null;
    let layoutFrame = 0;

    function layout() {
      if (!overlay || !card) return;
      const top = viewport?.offsetTop ?? 0;
      const left = viewport?.offsetLeft ?? 0;
      const height = viewport?.height ?? window.innerHeight;
      const width = viewport?.width ?? window.innerWidth;
      overlay.style.top = `${top}px`;
      overlay.style.left = `${left}px`;
      overlay.style.width = `${width}px`;
      overlay.style.height = `${height}px`;

      const cardWidth = card.offsetWidth;
      const cardHeight = card.offsetHeight;
      let x = (width - cardWidth) / 2;
      let y = step ? height - cardHeight - margin : (height - cardHeight) / 2;
      const rect = anchor?.getBoundingClientRect();
      const boundary = anchor?.closest("dialog")?.getBoundingClientRect();
      const visible = rect && rect.top >= Math.max(top, boundary?.top ?? top) - 1
        && rect.bottom <= Math.min(top + height, boundary?.bottom ?? top + height) + 1;

      if (visible) {
        const boxX = clamp(rect.left - left - 5, 4, width - 4);
        const boxY = clamp(rect.top - top - 5, 4, height - 4);
        const boxRight = clamp(rect.right - left + 5, boxX, width - 4);
        const boxBottom = clamp(rect.bottom - top + 5, boxY, height - 4);
        overlay.style.setProperty("--tour-box-x", `${boxX}px`);
        overlay.style.setProperty("--tour-box-y", `${boxY}px`);
        overlay.style.setProperty("--tour-box-width", `${boxRight - boxX}px`);
        overlay.style.setProperty("--tour-box-height", `${boxBottom - boxY}px`);
        x = (boxX + boxRight - cardWidth) / 2;
        const below = height - margin - boxBottom - gutter;
        const above = boxY - margin - gutter;
        y = below >= cardHeight || below >= above ? boxBottom + gutter : boxY - gutter - cardHeight;
      }

      overlay.dataset.spotlight = visible ? "on" : "off";
      overlay.style.setProperty("--tour-card-x", `${clamp(x, margin, width - cardWidth - margin)}px`);
      overlay.style.setProperty("--tour-card-y", `${clamp(y, margin, height - cardHeight - margin)}px`);
    }

    function scheduleLayout() {
      cancelAnimationFrame(layoutFrame);
      layoutFrame = requestAnimationFrame(layout);
    }

    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(scheduleLayout);
    const openFrame = requestAnimationFrame(() => {
      // When a study brief opens, place the tour above that dialog in the top layer.
      overlay.showModal();
      primaryRef.current?.focus({preventScroll:true});
      if (step) anchor = document.querySelector<HTMLElement>(`[data-tutorial="${step.target}"]`);
      layout();
      observer?.observe(card);
      if (!anchor) return;
      observer?.observe(anchor);

      const rect = anchor.getBoundingClientRect();
      const height = viewport?.height ?? window.innerHeight;
      const aim = Math.max(margin + 5, (height - card.offsetHeight - rect.height - gutter) / 2);
      const distance = rect.top - (viewport?.offsetTop ?? 0) - aim;
      const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
      const studyDialog = anchor.closest("dialog");
      if (studyDialog) studyDialog.scrollBy({top:distance, behavior});
      else window.scrollBy({top:distance, behavior});
      scheduleLayout();
    });

    window.addEventListener("scroll", scheduleLayout, true);
    window.addEventListener("resize", scheduleLayout);
    viewport?.addEventListener("scroll", scheduleLayout);
    viewport?.addEventListener("resize", scheduleLayout);
    return () => {
      cancelAnimationFrame(openFrame);
      cancelAnimationFrame(layoutFrame);
      observer?.disconnect();
      window.removeEventListener("scroll", scheduleLayout, true);
      window.removeEventListener("resize", scheduleLayout);
      viewport?.removeEventListener("scroll", scheduleLayout);
      viewport?.removeEventListener("resize", scheduleLayout);
      overlay.close();
    };
  }, [step]);

  return <dialog ref={overlayRef} className="bridge-tutorial" aria-labelledby="tutorial-title"
    aria-describedby="tutorial-copy" onCancel={event=>{event.preventDefault();skip();}}>
    <div className="tutorial-shade" aria-hidden="true"/>
    <div className="tutorial-spotlight" aria-hidden="true"/>
    <section ref={cardRef} className="tutorial-card">
      <div className="tutorial-meta">
        <span className="kicker">{typeof stage === "number" ? `${stage + 1} of ${tutorialSteps.length}` : "Bridge tutorial"}</span>
        {step&&<button type="button" className="text-btn" onClick={skip}>Skip tutorial</button>}
      </div>
      <h2 id="tutorial-title">{step?.title ?? "Get to know Bridge"}</h2>
      <p id="tutorial-copy">{step?.copy ?? "See how to find relevant research, connect with the right people, and get help moving a study into practice."}</p>
      <div className="tutorial-actions">
        {stage === "welcome"&&<button type="button" onClick={skip}>Explore on my own</button>}
        {typeof stage === "number"&&stage > 0&&<button type="button" onClick={back}>Back</button>}
        <button type="button" ref={primaryRef} className="primary" onClick={advance}>
          {stage === "welcome" ? "Start tutorial" : isLast ? "Start exploring" : "Next"}
        </button>
      </div>
    </section>
  </dialog>;
}
