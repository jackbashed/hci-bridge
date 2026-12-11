import {useEffect,useRef} from "react";

const tutorialKey = "bridge-tutorial-v1";
export const pilotQuestion = "Could your team cover weekends during the pilot?";

export const tutorialSteps = [
  {
    view: "library", target: "my-profile",
    title: "Start with what you need",
    problem: "A clinician looking for evidence and a researcher looking for a pilot site come to Bridge with different goals.",
    help: "Use the profile button in the top bar to choose your roles, interests, and where to start. You can also explore right away.",
  },
  {
    view: "library", target: "research-filters",
    title: "Find evidence for your patients",
    problem: "A rehab team wants to test earlier movement after hip fracture. They need evidence from patients like theirs.",
    help: "Filter by topic, year, or patient population to narrow the research library to studies worth reading.",
  },
  {
    view: "library", target: "study-limits",
    title: "See what the study can tell you",
    problem: "Patients who moved sooner left the hospital earlier. Their underlying health could also explain part of that difference.",
    help: "The study brief puts the findings beside who was studied and the study’s limitations. That helps the team decide what its own pilot needs to test.",
  },
  {
    view: "library", target: "study-contact",
    title: "Ask what the paper leaves open",
    problem: "The team still needs practical details, such as how much staff training the protocol required.",
    help: "Connect with Researcher shows contact options for the study. If Bridge has no contact listed, you can open the original paper or browse Matching.",
  },
  {
    view: "matching", target: "partner-fit",
    title: "Check if a partner can run the pilot",
    problem: "Westfield offers a pilot site and a clinical lead. Weekend staffing still needs confirmation.",
    help: "Matching puts what a partner can offer beside what you need to confirm, so you know which question to ask first.",
  },
  {
    view: "matching", target: "partner-message",
    title: "Turn a match into a next step",
    problem: "The team needs an answer about weekend coverage before it can plan the pilot.",
    help: "Message the partner with a specific question like the one shown here. Starting from a study keeps its title attached to the conversation.",
  },
  {
    view: "asks", target: "post-request",
    title: "Ask the wider network",
    problem: "The team has a protocol and can train staff. It still needs a rehab unit with weekend coverage.",
    help: "Post what you need and what you can provide. Each request has a discussion page where teams can ask questions and offer help.",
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

export function Tutorial({stage,advance,back,skip,setupProfile}: {
  stage: "welcome" | number;
  advance: () => void;
  back: () => void;
  skip: () => void;
  setupProfile?: () => void;
}) {
  const overlayRef = useRef<HTMLDialogElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const step = typeof stage === "number" ? tutorialSteps[stage] : undefined;
  const isLast = stage === tutorialSteps.length - 1;
  const showSetup = isLast && setupProfile !== undefined;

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
      const cardHeight = Math.min(card.scrollHeight + card.offsetHeight - card.clientHeight, height - margin * 2);
      let x = (width - cardWidth) / 2;
      let y = step ? height - cardHeight - margin : (height - cardHeight) / 2;
      let maxCardHeight = height - margin * 2;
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
        const placeBelow = below >= cardHeight || below >= above;
        maxCardHeight = Math.max(110, placeBelow ? below : above);
        y = placeBelow ? boxBottom + gutter : boxY - gutter - Math.min(cardHeight, maxCardHeight);
      }

      overlay.dataset.spotlight = visible ? "on" : "off";
      overlay.style.setProperty("--tour-card-max-height", `${maxCardHeight}px`);
      overlay.style.setProperty("--tour-card-x", `${clamp(x, margin, width - cardWidth - margin)}px`);
      overlay.style.setProperty("--tour-card-y", `${clamp(y, margin, height - Math.min(cardHeight, maxCardHeight) - margin)}px`);
    }

    function scheduleLayout() {
      cancelAnimationFrame(layoutFrame);
      layoutFrame = requestAnimationFrame(layout);
    }

    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(scheduleLayout);
    const openFrame = requestAnimationFrame(() => {
      // Place the tour above any study brief or conversation in the top layer.
      overlay.showModal();
      primaryRef.current?.focus({preventScroll:true});
      card.scrollTop = 0;
      if (step) anchor = document.querySelector<HTMLElement>(`[data-tutorial="${step.target}"]`);
      layout();
      observer?.observe(card);
      if (!anchor) return;
      observer?.observe(anchor);

      const rect = anchor.getBoundingClientRect();
      const height = viewport?.height ?? window.innerHeight;
      const aim = Math.max(margin + 5, (height - card.scrollHeight - rect.height - gutter) / 2);
      const distance = rect.top - (viewport?.offsetTop ?? 0) - aim;
      const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
      const featureDialog = anchor.closest("dialog");
      if (featureDialog) featureDialog.scrollBy({top:distance, behavior});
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
      <div id="tutorial-copy" className="tutorial-copy">
        {step?<>
          <p><strong>The problem</strong>{step.problem}</p>
          <p><strong>How Bridge helps</strong>{step.help}</p>
        </>:<p>Follow a rehab team from finding evidence to planning a pilot. {tutorialSteps.length} short steps show where the team gets stuck and how Bridge helps.</p>}
      </div>
      <div className="tutorial-actions">
        {stage === "welcome"&&<button type="button" onClick={skip}>Explore on my own</button>}
        {typeof stage === "number"&&stage > 0&&<button type="button" onClick={back}>Back</button>}
        <button type="button" ref={primaryRef} className={showSetup ? undefined : "primary"} onClick={advance}>
          {stage === "welcome" ? "Start tutorial" : isLast ? "Start exploring" : "Next"}
        </button>
        {showSetup&&<button type="button" className="primary" onClick={setupProfile}>Set up profile</button>}
      </div>
    </section>
  </dialog>;
}
