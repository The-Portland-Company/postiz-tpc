'use client';

import { FC, useCallback, useEffect, useState } from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { mcpCall } from '@gitroom/frontend/components/tpc/mcp.client';
import { CostBanner } from '@gitroom/frontend/components/tpc/cost-banner.component';

type Platform = 'tiktok' | 'reels' | 'shorts';

const PLATFORMS: { key: Platform; label: string; seconds: number }[] = [
  { key: 'tiktok', label: 'TikTok', seconds: 30 },
  { key: 'reels', label: 'Instagram Reels', seconds: 30 },
  { key: 'shorts', label: 'YouTube Shorts', seconds: 45 },
];

interface Estimate {
  platform?: string;
  seconds?: number;
  cents?: number;
  dollars?: number;
}

const money = (dollars?: number, cents?: number) => {
  if (typeof dollars === 'number') return `$${dollars.toFixed(2)}`;
  if (typeof cents === 'number') return `$${(cents / 100).toFixed(2)}`;
  return '—';
};

export const UgcComponent: FC = () => {
  const fetch = useFetch();

  const [cards, setCards] = useState<Record<string, Estimate | null>>({});
  const [cardsError, setCardsError] = useState('');

  const [customSeconds, setCustomSeconds] = useState(30);
  const [customEstimate, setCustomEstimate] = useState<Estimate | null>(null);
  const [customMsg, setCustomMsg] = useState('');

  const [script, setScript] = useState('');
  const [platform, setPlatform] = useState<Platform>('tiktok');
  const [avatarId, setAvatarId] = useState('');
  const [voiceId, setVoiceId] = useState('');

  const [prepared, setPrepared] = useState('');
  const [prepareMsg, setPrepareMsg] = useState('');
  const [generateMsg, setGenerateMsg] = useState('');
  const [generating, setGenerating] = useState(false);

  // Fetch the per-platform cost cards once (estimate_ugc_cost is free).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const results = await Promise.all(
          PLATFORMS.map((p) =>
            mcpCall<Estimate>(fetch, 'estimate_ugc_cost', {
              platform: p.key,
              duration_seconds: p.seconds,
            })
          )
        );
        if (cancelled) return;
        const next: Record<string, Estimate | null> = {};
        PLATFORMS.forEach((p, i) => {
          next[p.key] = results[i];
        });
        setCards(next);
      } catch (err) {
        if (!cancelled)
          setCardsError(
            err instanceof Error ? err.message : 'Could not load estimates.'
          );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fetch]);

  const estimateCustom = useCallback(async () => {
    const s = Math.max(0, Number(customSeconds) || 0);
    if (s <= 0) {
      setCustomEstimate(null);
      setCustomMsg('');
      return;
    }
    setCustomMsg('Estimating…');
    try {
      const est = await mcpCall<Estimate>(fetch, 'estimate_ugc_cost', {
        platform,
        duration_seconds: s,
      });
      setCustomEstimate(est);
      setCustomMsg('');
    } catch (err) {
      setCustomEstimate(null);
      setCustomMsg(err instanceof Error ? err.message : 'Estimate failed.');
    }
  }, [fetch, customSeconds, platform]);

  const prepare = useCallback(() => {
    setPrepareMsg('');
    setGenerateMsg('');
    const problems: string[] = [];
    if (!script.trim()) problems.push('Add a script.');
    if (!avatarId.trim()) problems.push('Add an avatar ID.');
    if (!voiceId.trim()) problems.push('Add a voice ID.');
    if (problems.length) {
      setPrepared('');
      setPrepareMsg(problems.join(' '));
      return;
    }
    const args = {
      script: script.trim(),
      platform,
      avatarId: avatarId.trim(),
      voiceId: voiceId.trim(),
    };
    const card = cards[platform];
    const cost =
      card && typeof card.cents === 'number'
        ? ` (estimated ${card.cents} cents, ${money(card.dollars, card.cents)})`
        : '';
    setPrepared(
      `generate_ugc_video${cost}\n` + JSON.stringify(args, null, 2)
    );
    setPrepareMsg(
      'Request prepared. This did not charge credits. Use Generate video to send it.'
    );
  }, [script, platform, avatarId, voiceId, cards]);

  // Explicit, metered call. The tool validates (e.g. "avatarId and voiceId are
  // required…") before charging.
  const generate = useCallback(async () => {
    setGenerateMsg('');
    setGenerating(true);
    try {
      const args: Record<string, any> = {
        script: script.trim(),
        platform,
      };
      if (avatarId.trim()) args.avatarId = avatarId.trim();
      if (voiceId.trim()) args.voiceId = voiceId.trim();
      const result = await mcpCall(fetch, 'generate_ugc_video', args);
      setGenerateMsg(
        typeof result === 'string' ? result : JSON.stringify(result, null, 2)
      );
    } catch (err) {
      setGenerateMsg(
        err instanceof Error ? err.message : 'Could not generate the video.'
      );
    } finally {
      setGenerating(false);
    }
  }, [fetch, script, platform, avatarId, voiceId]);

  return (
    <div className="p-[24px] text-[#1c1b19]">
      <div className="max-w-[1100px] mx-auto">
        <header>
          <h1 className="text-[22px] m-0 mb-[6px] tracking-[-0.01em]">
            UGC avatar video
          </h1>
          <p className="m-0 text-[#6b6a66] text-[14px] leading-[1.5]">
            AI avatar clips in 9:16 (1080 x 1920) for TikTok, Reels and Shorts.
            Estimates use about 9.7 cents per second.
          </p>
          <CostBanner feature="ugc" />
        </header>

        <section className="mt-[28px]">
          <h2 className="text-[15px] m-0 mb-[12px]">Typical cost per clip</h2>
          {cardsError && (
            <p className="text-[12.5px] text-[#b4552f] mb-[10px]">
              {cardsError}
            </p>
          )}
          <div className="grid gap-[14px] grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
            {PLATFORMS.map((p) => {
              const est = cards[p.key];
              return (
                <div
                  key={p.key}
                  className="bg-white border border-[#e2e0da] rounded-[12px] p-[18px]"
                >
                  <div className="text-[12px] uppercase tracking-[0.05em] text-[#6b6a66]">
                    {p.label}
                  </div>
                  <div className="text-[26px] font-semibold my-[4px]">
                    {est ? money(est.dollars, est.cents) : '…'}
                  </div>
                  <div className="text-[12.5px] text-[#6b6a66]">
                    {p.seconds}s clip
                    {est && typeof est.cents === 'number'
                      ? ` · ${est.cents} cents`
                      : ''}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex gap-[12px] items-end flex-wrap mt-[14px]">
            <label className="text-[12.5px] text-[#6b6a66] flex flex-col gap-[4px]">
              Clip length (seconds)
              <input
                type="number"
                min={5}
                max={180}
                className="text-[13.5px] p-[8px_10px] border border-[#e2e0da] rounded-[8px] w-[140px]"
                value={customSeconds}
                onChange={(e) => setCustomSeconds(Number(e.target.value))}
              />
            </label>
            <button
              type="button"
              onClick={estimateCustom}
              className="text-[13.5px] py-[9px] px-[16px] border-0 rounded-[8px] bg-[#b4552f] text-white cursor-pointer"
            >
              Estimate
            </button>
            <p className="text-[#6b6a66] text-[13px] m-0">
              {customMsg
                ? customMsg
                : customEstimate && typeof customEstimate.cents === 'number'
                ? `${customEstimate.seconds ?? customSeconds}s clip: about ${money(
                    customEstimate.dollars,
                    customEstimate.cents
                  )} (${customEstimate.cents} cents)`
                : ''}
            </p>
          </div>
        </section>

        <section className="mt-[28px]">
          <h2 className="text-[15px] m-0 mb-[12px]">Generate a video</h2>
          <div className="bg-white border border-[#e2e0da] rounded-[12px] p-[18px]">
            <label className="text-[12.5px] text-[#6b6a66] flex flex-col gap-[4px] w-full">
              Script
              <textarea
                className="w-full text-[13.5px] p-[8px_10px] border border-[#e2e0da] rounded-[8px] min-h-[120px] resize-y"
                placeholder="What the avatar should say…"
                value={script}
                onChange={(e) => setScript(e.target.value)}
              />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-[12px] mt-[12px]">
              <label className="text-[12.5px] text-[#6b6a66] flex flex-col gap-[4px] w-full">
                Platform
                <select
                  className="w-full text-[13.5px] p-[8px_10px] border border-[#e2e0da] rounded-[8px] bg-white"
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value as Platform)}
                >
                  <option value="tiktok">TikTok (30s)</option>
                  <option value="reels">Instagram Reels (30s)</option>
                  <option value="shorts">YouTube Shorts (45s)</option>
                </select>
              </label>
              <label className="text-[12.5px] text-[#6b6a66] flex flex-col gap-[4px] w-full">
                Avatar ID
                <input
                  type="text"
                  className="w-full text-[13.5px] p-[8px_10px] border border-[#e2e0da] rounded-[8px]"
                  placeholder="HeyGen avatar id"
                  value={avatarId}
                  onChange={(e) => setAvatarId(e.target.value)}
                />
              </label>
              <label className="text-[12.5px] text-[#6b6a66] flex flex-col gap-[4px] w-full">
                Voice ID
                <input
                  type="text"
                  className="w-full text-[13.5px] p-[8px_10px] border border-[#e2e0da] rounded-[8px]"
                  placeholder="HeyGen voice id"
                  value={voiceId}
                  onChange={(e) => setVoiceId(e.target.value)}
                />
              </label>
            </div>
            <div className="flex gap-[12px] flex-wrap items-center">
              <button
                type="button"
                onClick={prepare}
                className="text-[13.5px] py-[9px] px-[16px] border border-[#b4552f] rounded-[8px] bg-white text-[#b4552f] cursor-pointer mt-[14px]"
              >
                Prepare request
              </button>
              <button
                type="button"
                disabled={generating}
                onClick={generate}
                className="text-[13.5px] py-[9px] px-[16px] border-0 rounded-[8px] bg-[#b4552f] text-white cursor-pointer mt-[14px] disabled:opacity-50"
              >
                Generate video
              </button>
            </div>
            {prepared && (
              <div className="mt-[14px] font-mono text-[12.5px] bg-[#f2e2d8] text-[#1c1b19] rounded-[8px] p-[12px] whitespace-pre-wrap">
                {prepared}
              </div>
            )}
            {prepareMsg && (
              <p className="text-[12.5px] text-[#6b6a66] mt-[10px]">
                {prepareMsg}
              </p>
            )}
            {generateMsg && (
              <div
                className="mt-[10px] font-mono text-[12.5px] bg-[#f2e2d8] text-[#1c1b19] rounded-[8px] p-[12px] whitespace-pre-wrap"
                role="status"
              >
                {generateMsg}
              </div>
            )}
            <p className="text-[12.5px] text-[#6b6a66] mt-[10px]">
              Prepare request does not charge credits. Generate video is metered
              and sends the request through the MCP server; it validates
              (avatar and voice are required) before charging.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};
