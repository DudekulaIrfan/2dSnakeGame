import {
  Apple,
  ChevronRight,
  Gamepad2,
  Grid3X3,
  Monitor,
  MousePointer2,
  Pause,
  RotateCcw,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";

export type GuideDevice = "desktop" | "mobile";

interface HowToPlayProps {
  device: GuideDevice;
  onDeviceChange: (device: GuideDevice) => void;
  onClose: () => void;
}

export function detectGuideDevice(): GuideDevice {
  if (typeof window === "undefined") return "desktop";
  const isCoarsePointer = typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches;
  return isCoarsePointer || window.innerWidth < 700 ? "mobile" : "desktop";
}

function FoodReference() {
  return (
    <div className="guide-visual food-reference" aria-hidden="true">
      <span className="reference-food"><Apple size={17} /></span>
      <span className="reference-spark">✦</span>
      <span className="reference-orbit" />
    </div>
  );
}

function PathReference() {
  return (
    <div className="guide-visual path-reference" aria-hidden="true">
      <svg viewBox="0 0 140 82">
        <path d="M17 63H58V22H116" fill="none" stroke="currentColor" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="116" cy="22" r="7" fill="currentColor" />
        <circle cx="116" cy="22" r="2.5" fill="#17251f" />
        <path d="M17 63H58V22H116" fill="none" stroke="rgba(255,255,255,.22)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

export default function HowToPlay({ device, onDeviceChange, onClose }: HowToPlayProps) {
  const isDesktop = device === "desktop";

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="howto-modal" role="dialog" aria-modal="true" aria-labelledby="howto-title">
        <div className="modal-header">
          <div>
            <span className="eyebrow">Quick guide · about 60 seconds</span>
            <h2 id="howto-title">How to play</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close how to play">
            <X size={20} />
          </button>
        </div>
        <p className="modal-intro">One goal: fill every square. Eat fruit, grow longer, and leave yourself room to turn.</p>

        <div className="guide-tabs" role="tablist" aria-label="Choose a device guide">
          <button
            type="button"
            role="tab"
            aria-selected={isDesktop}
            className={isDesktop ? "active" : ""}
            onClick={() => onDeviceChange("desktop")}
          >
            <Monitor size={16} /> Desktop guide
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isDesktop}
            className={!isDesktop ? "active" : ""}
            onClick={() => onDeviceChange("mobile")}
          >
            <Smartphone size={16} /> Mobile guide
          </button>
        </div>

        <div className="guide-device-label">
          {isDesktop ? <Monitor size={15} /> : <Smartphone size={15} />}
          {isDesktop ? "Desktop controls" : "Mobile controls"}
        </div>

        <div className="guide-grid">
          <article className="guide-step">
            {isDesktop ? (
              <div className="guide-visual key-reference" aria-hidden="true">
                <kbd>↑</kbd>
                <kbd>←</kbd>
                <kbd>↓</kbd>
                <kbd>→</kbd>
              </div>
            ) : (
              <div className="guide-visual swipe-reference" aria-hidden="true">
                <span className="swipe-phone"><Smartphone size={23} /></span>
                <span className="swipe-arrows">↔</span>
              </div>
            )}
            <span className="step-number">01 · STEER</span>
            <h3>{isDesktop ? "Use your keyboard" : "Swipe or tap"}</h3>
            <p>
              {isDesktop
                ? "Use the arrow keys or WASD to turn your snake."
                : "Swipe the board in a direction, or tap the direction pad below the game."}
            </p>
          </article>

          <article className="guide-step">
            <FoodReference />
            <span className="step-number">02 · GROW</span>
            <h3>Eat one fruit</h3>
            <p>Every fruit adds <strong>one segment</strong> and <strong>10 points</strong>. There is no fruit limit.</p>
          </article>

          <article className="guide-step">
            <PathReference />
            <span className="step-number">03 · WIN</span>
            <h3>Fill all 400 squares</h3>
            <p>Avoid the walls and your own body. Keep eating until your snake covers the whole board.</p>
          </article>
        </div>

        <div className="guide-goal">
          <Grid3X3 size={20} />
          <div>
            <strong>The board is your progress bar</strong>
            <p>{isDesktop ? "Watch the Board fill meter below the game. It reaches 100% when you win the level." : "Watch the Board fill meter under the game. Each new segment moves you closer to 100%."}</p>
          </div>
        </div>

        <div className="guide-controls" aria-label={isDesktop ? "Desktop keyboard shortcuts" : "Mobile game buttons"}>
          {isDesktop ? (
            <>
              <span><kbd>Space</kbd> Pause / resume</span>
              <span><kbd>R</kbd> Restart</span>
              <span><kbd>Esc</kbd> Pause</span>
            </>
          ) : (
            <>
              <span><Pause size={15} /> Pause button</span>
              <span><RotateCcw size={15} /> Restart button</span>
              <span><MousePointer2 size={15} /> Swipe to steer</span>
            </>
          )}
        </div>

        <div className="hint-box">
          <Sparkles size={19} />
          <div>
            <strong>A tiny hint</strong>
            <p>{isDesktop ? "Plan two turns ahead. As your snake gets longer, always leave yourself an exit." : "Use short swipes for each turn. As your snake gets longer, always leave yourself an exit."}</p>
          </div>
        </div>

        <div className="modal-footer">
          <span className="keyboard-note"><Gamepad2 size={15} /> {isDesktop ? "Keyboard ready" : "Touch controls ready"}</span>
          <button className="primary-button" type="button" onClick={onClose}>
            Got it, let&apos;s play <ChevronRight size={17} />
          </button>
        </div>
      </section>
    </div>
  );
}
