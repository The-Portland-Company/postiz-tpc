'use client';

import { FC, useEffect, useRef } from 'react';

type Feature = 'generate' | 'ugc' | 'demos';

const TPC_GREEN = '#10b981';

interface SampleModalProps {
  open: boolean;
  onClose: () => void;
  feature: Feature;
}

const SAMPLE_POSTS = [
  {
    brand: 'Ridgeline Coffee Roasters',
    text: 'New small-batch Ethiopia just landed — bright, berry-forward, roasted this morning. First pour is on us before 9am. ☕ #coffee #smallbatch #freshroast',
  },
  {
    brand: 'Ridgeline Coffee Roasters',
    text: 'Rainy morning? We saved you a window seat and a fresh cortado. Open till 6. 🌧️ #coffeeshop #cozy #localfavorite',
  },
  {
    brand: 'Eastside Strength Gym',
    text: 'Your first week is free. Bring a friend, we will show you the ropes — no pressure, all progress. 💪 #gym #fitness #freetrial',
  },
];

export const SampleModal: FC<SampleModalProps> = ({ open, onClose, feature }) => {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const generateRef = useRef<HTMLDivElement | null>(null);
  const ugcRef = useRef<HTMLDivElement | null>(null);
  const demosRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    previouslyFocusedRef.current =
      (document.activeElement as HTMLElement | null) ?? null;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Focus the close button and scroll the active section into view.
    const refForFeature =
      feature === 'generate'
        ? generateRef
        : feature === 'ugc'
        ? ugcRef
        : demosRef;

    closeButtonRef.current?.focus();
    refForFeature.current?.scrollIntoView({ block: 'start' });

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      previouslyFocusedRef.current?.focus?.();
    };
  }, [open, feature, onClose]);

  if (!open) {
    return null;
  }

  const headingId = 'tpc-sample-modal-heading';

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-[16px]"
      style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        className="bg-white rounded-[12px] w-full max-w-[640px] max-h-[90vh] overflow-auto shadow-xl"
        style={{ borderTop: `4px solid ${TPC_GREEN}` }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white flex items-center justify-between gap-[16px] p-[16px_18px] border-b border-[#e2e0da]">
          <h2
            id={headingId}
            className="m-0 text-[16px] font-semibold text-[#1c1b19]"
          >
            See a sample
          </h2>
          <button
            type="button"
            ref={closeButtonRef}
            onClick={onClose}
            aria-label="Close"
            className="text-[20px] leading-none bg-transparent border-0 cursor-pointer text-[#6b6a66] py-[4px] px-[8px] rounded-[6px] hover:bg-[#f3f2ef]"
          >
            ×
          </button>
        </div>

        <div className="p-[18px]">
          <div ref={generateRef} className="mb-[28px]">
            <h3
              className="m-0 mb-[6px] text-[14px] font-semibold"
              style={{ color: TPC_GREEN }}
            >
              AI posts
            </h3>
            <p className="m-0 mb-[12px] text-[12.5px] text-[#6b6a66] leading-[1.5]">
              A few ready-to-post captions written for a business, so you can
              edit and publish in seconds.
            </p>
            <div className="flex flex-col gap-[10px]">
              {SAMPLE_POSTS.map((post, i) => (
                <div
                  key={i}
                  className="border border-[#e2e0da] rounded-[10px] p-[12px]"
                >
                  <div className="flex items-center gap-[8px] mb-[6px]">
                    <span
                      className="text-[10.5px] font-semibold uppercase tracking-wide py-[2px] px-[6px] rounded-[4px] text-white"
                      style={{ backgroundColor: TPC_GREEN }}
                    >
                      Sample
                    </span>
                    <span className="text-[12px] font-semibold text-[#1c1b19]">
                      {post.brand}
                    </span>
                  </div>
                  <p className="m-0 text-[13px] text-[#1c1b19] leading-[1.5]">
                    {post.text}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div ref={ugcRef} className="mb-[28px]">
            <h3
              className="m-0 mb-[6px] text-[14px] font-semibold"
              style={{ color: TPC_GREEN }}
            >
              Video
            </h3>
            <p className="m-0 mb-[12px] text-[12.5px] text-[#6b6a66] leading-[1.5]">
              A short presenter-style clip, made from a script — ready for
              TikTok, Reels or Shorts.
            </p>
            <video
              controls
              preload="metadata"
              className="w-full rounded-[10px] border border-[#e2e0da]"
              src="https://dynamic.heygen.ai/www/video/East_Austin_Home_Tour_UGC_FINAL_5hMfC7TKq.mp4"
            />
            <p className="m-0 mt-[8px] text-[11.5px] text-[#6b6a66]">
              Powered by{' '}
              <a
                href="https://www.heygen.com"
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
                style={{ color: TPC_GREEN }}
              >
                HeyGen
              </a>
            </p>
          </div>

          <div ref={demosRef} className="mb-[8px]">
            <h3
              className="m-0 mb-[6px] text-[14px] font-semibold"
              style={{ color: TPC_GREEN }}
            >
              Demo
            </h3>
            <p className="m-0 mb-[12px] text-[12.5px] text-[#6b6a66] leading-[1.5]">
              An interactive click-through that walks someone through your
              product, step by step.
            </p>
            <div
              className="rounded-[10px] border border-[#e2e0da] overflow-hidden"
              style={{ aspectRatio: '16 / 10' }}
            >
              <iframe
                title="Interactive product demo sample"
                src="https://app.supademo.com/embed/cmggyvqgc012uwl0iuhntjldt"
                allow="fullscreen"
                loading="lazy"
                className="w-full h-full border-0"
              />
            </div>
            <p className="m-0 mt-[8px] text-[11.5px] text-[#6b6a66]">
              <a
                href="https://app.supademo.com/demo/cmggyvqgc012uwl0iuhntjldt"
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
                style={{ color: TPC_GREEN }}
              >
                Open in a new tab
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
