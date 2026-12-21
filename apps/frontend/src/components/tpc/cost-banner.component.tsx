'use client';

import { FC, useCallback, useState } from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';

type Feature = 'generate' | 'ugc' | 'demos';

const TPC_GREEN = '#10b981';
const TPC_GREEN_HOVER = '#059669';

const ROWS: {
  feature: Feature;
  label: string;
  provider: string;
  providerHref?: string;
  cost: string;
  exampleHref?: string;
  exampleLabel?: string;
}[] = [
  {
    feature: 'generate',
    label: 'Generate posts',
    provider: 'AI assistant',
    cost: 'est. ~$0.25 per generation',
  },
  {
    feature: 'ugc',
    label: 'UGC video',
    provider: 'HeyGen',
    providerHref: 'https://www.heygen.com',
    cost: 'est. $0.05/sec (~$1.50 per 30s TikTok/Reels clip, ~$2.25 per 45s YouTube Short)',
    exampleHref: 'https://www.heygen.com/showcase',
    exampleLabel: 'See an example',
  },
  {
    feature: 'demos',
    label: 'Product demos',
    provider: 'Supademo',
    providerHref: 'https://supademo.com',
    cost: 'est. $0.15 per demo',
    exampleHref: 'https://supademo.com/showcase',
    exampleLabel: 'See an example (what 15 cents makes)',
  },
];

interface TopupResponse {
  url?: string;
  amount_cents?: number;
  error?: string;
}

export function CostBanner({ feature }: { feature: Feature }) {
  const fetch = useFetch();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const topUp = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/tpc/billing/credit-topup', {
        method: 'POST',
        body: JSON.stringify({}),
      });

      let json: TopupResponse = {};
      try {
        json = (await res.json()) as TopupResponse;
      } catch {
        json = {};
      }

      if (!res.ok || json?.error) {
        setError(json?.error || `Could not start checkout (${res.status}).`);
        return;
      }
      if (json?.url) {
        window.open(json.url, '_blank', 'noopener');
      } else {
        setError('Checkout link was not returned.');
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not reach the billing service.'
      );
    } finally {
      setLoading(false);
    }
  }, [fetch]);

  return (
    <section
      className="bg-white border rounded-[12px] p-[16px_18px] mb-[20px]"
      style={{ borderColor: TPC_GREEN }}
      aria-label="AI credits and billing"
    >
      <div className="flex items-start justify-between gap-[16px] flex-wrap">
        <p className="m-0 text-[13px] text-[#1c1b19] leading-[1.5] max-w-[640px]">
          Paid from your account&rsquo;s credit balance. Minimum top-up $5.00.
        </p>
        <button
          type="button"
          onClick={topUp}
          disabled={loading}
          aria-busy={loading}
          className="text-[13px] font-semibold py-[8px] px-[14px] rounded-[8px] border-0 text-white cursor-pointer disabled:opacity-60 transition-colors"
          style={{ backgroundColor: loading ? TPC_GREEN_HOVER : TPC_GREEN }}
        >
          {loading ? 'Opening…' : 'Add credits'}
        </button>
      </div>

      {error && (
        <p className="text-[12.5px] text-[#b4552f] mt-[10px] m-0" role="status">
          {error}
        </p>
      )}

      <table className="w-full mt-[14px] border-collapse text-[12.5px]">
        <thead>
          <tr className="text-left text-[#6b6a66]">
            <th className="font-semibold py-[6px] pr-[12px] border-b border-[#e2e0da]">
              Feature
            </th>
            <th className="font-semibold py-[6px] pr-[12px] border-b border-[#e2e0da]">
              Provider
            </th>
            <th className="font-semibold py-[6px] border-b border-[#e2e0da]">
              Estimated cost
            </th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => {
            const active = row.feature === feature;
            return (
              <tr
                key={row.feature}
                style={{
                  backgroundColor: active ? '#ecfdf5' : undefined,
                  color: active ? '#065f46' : '#6b6a66',
                  fontWeight: active ? 600 : 400,
                }}
              >
                <td className="py-[6px] pr-[12px] align-top">{row.label}</td>
                <td className="py-[6px] pr-[12px] align-top">
                  {row.providerHref ? (
                    <a
                      href={row.providerHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline"
                      style={{ color: TPC_GREEN }}
                    >
                      {row.provider}
                    </a>
                  ) : (
                    row.provider
                  )}
                </td>
                <td className="py-[6px] align-top">
                  {row.cost}
                  {row.exampleHref && (
                    <>
                      {' '}
                      <a
                        href={row.exampleHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline"
                        style={{ color: TPC_GREEN }}
                      >
                        {row.exampleLabel}
                      </a>
                    </>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <p className="text-[11.5px] text-[#6b6a66] mt-[12px] m-0">
        Costs are shared across the team for now.
      </p>
    </section>
  );
}
