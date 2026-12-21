'use client';

import { FC, useCallback, useMemo, useState } from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { mcpCall } from '@gitroom/frontend/components/tpc/mcp.client';
import { CostBanner } from '@gitroom/frontend/components/tpc/cost-banner.component';

const X_LIMIT = 280;

const NETWORKS: { value: string; label: string }[] = [
  { value: 'x', label: 'X' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'threads', label: 'Threads' },
  { value: 'bluesky', label: 'Bluesky' },
];

const LABELS: Record<string, string> = NETWORKS.reduce(
  (acc, n) => ({ ...acc, [n.value]: n.label }),
  {} as Record<string, string>
);

const label = (network: string) => LABELS[network] || network;

interface Variant {
  network: string;
  text: string;
  sourceFacts?: string[];
}

interface VariantState extends Variant {
  key: string;
  approved: boolean;
}

// Normalise the many shapes generate_posts might return into a Variant[].
function extractVariants(data: any): Variant[] {
  const raw = Array.isArray(data)
    ? data
    : data?.variants || data?.result?.variants || data?.posts || [];
  if (!Array.isArray(raw)) return [];
  return raw
    .map((v: any) => ({
      network: String(v?.network || v?.platform || '').toLowerCase(),
      text: String(v?.text ?? v?.content ?? ''),
      sourceFacts: Array.isArray(v?.sourceFacts)
        ? v.sourceFacts.map((f: any) => String(f))
        : undefined,
    }))
    .filter((v: Variant) => v.text);
}

// Some low-credit / informational responses come back as a bare string.
function asMessage(data: any): string | null {
  if (typeof data === 'string') return data;
  if (data && typeof data.message === 'string') return data.message;
  return null;
}

const VariantCard: FC<{
  variant: VariantState;
  onChange: (text: string) => void;
  onApprove: () => void;
}> = ({ variant, onChange, onApprove }) => {
  const len = variant.text.length;
  const isX = variant.network === 'x';
  const over = isX && len > X_LIMIT;

  const warnings = useMemo(() => {
    const msgs: string[] = [];
    if (isX && /#\w+/.test(variant.text))
      msgs.push('X drafts should have no hashtags.');
    if (/better than/i.test(variant.text))
      msgs.push('Remove the phrase "better than".');
    return msgs;
  }, [variant.text, isX]);

  return (
    <div
      className="border rounded-[10px] p-[14px_16px] mb-[12px]"
      style={{ borderColor: variant.approved ? '#3d7a4f' : '#e2e0da' }}
    >
      <div className="text-[11.5px] text-[#6b6a66] mb-[8px] flex justify-between items-center gap-[10px] flex-wrap">
        <span className="text-[11px] uppercase tracking-[0.05em] py-[2px] px-[7px] rounded-full bg-[#f2e2d8] text-[#b4552f] font-semibold">
          {label(variant.network)}
        </span>
        <span
          className="font-mono"
          style={{ color: over ? '#b4552f' : isX ? '#3d7a4f' : undefined, fontWeight: over ? 600 : undefined }}
        >
          {isX ? `${len} / ${X_LIMIT}` : `${len} chars`}
        </span>
      </div>
      <textarea
        className="w-full text-[13.5px] p-[8px_10px] border border-[#e2e0da] rounded-[8px] min-h-[92px] leading-[1.55] resize-y"
        value={variant.text}
        onChange={(e) => onChange(e.target.value)}
      />
      {warnings.length > 0 && (
        <p className="text-[12px] text-[#b4552f] mt-[6px]">
          {warnings.join(' ')}
        </p>
      )}
      {variant.sourceFacts && variant.sourceFacts.length > 0 && (
        <ul className="text-[12px] text-[#6b6a66] mt-[8px] pl-[16px] list-disc">
          {variant.sourceFacts.map((f, i) => (
            <li key={i} className="mb-[2px]">
              {f}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-[10px]">
        <button
          type="button"
          disabled={variant.approved}
          onClick={onApprove}
          className="text-[13px] font-semibold py-[8px] px-[14px] rounded-[8px] border border-[#b4552f] bg-[#b4552f] text-white disabled:opacity-50"
        >
          {variant.approved ? 'Approved' : 'Approve'}
        </button>
      </div>
    </div>
  );
};

export const GenerateComponent: FC = () => {
  const fetch = useFetch();

  const [product, setProduct] = useState('');
  const [goal, setGoal] = useState('');
  const [tone, setTone] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [count, setCount] = useState(2);
  const [networks, setNetworks] = useState<string[]>(['x', 'linkedin']);

  const [variants, setVariants] = useState<VariantState[]>([]);
  const [activeTab, setActiveTab] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const toggleNetwork = (value: string) => {
    setNetworks((prev) =>
      prev.includes(value) ? prev.filter((n) => n !== value) : [...prev, value]
    );
  };

  const grouped = useMemo(() => {
    const groups: Record<string, VariantState[]> = {};
    const order: string[] = [];
    variants.forEach((v) => {
      if (!groups[v.network]) {
        groups[v.network] = [];
        order.push(v.network);
      }
      groups[v.network].push(v);
    });
    return { groups, order };
  }, [variants]);

  const submit = useCallback(async () => {
    setError('');
    setNotice('');
    if (!product.trim() || !goal.trim()) {
      setError('Product and goal are required.');
      return;
    }
    if (!networks.length) {
      setError('Pick at least one network.');
      return;
    }

    const args: Record<string, any> = {
      product: product.trim(),
      goal: goal.trim(),
      networks,
      count: Math.min(10, Math.max(1, Number(count) || 2)),
    };
    if (tone.trim()) args.tone = tone.trim();
    if (websiteUrl.trim()) args.websiteUrl = websiteUrl.trim();

    setLoading(true);
    setStatus('Generating…');
    try {
      const data = await mcpCall(fetch, 'generate_posts', args);
      const parsed = extractVariants(data);
      if (!parsed.length) {
        // No drafts: surface any low-credit / informational message gracefully.
        const message = asMessage(data);
        setVariants([]);
        setActiveTab(null);
        if (message) {
          setNotice(message);
          setStatus('');
        } else {
          setStatus('No drafts came back. Try different wording.');
        }
        return;
      }
      const state: VariantState[] = parsed.map((v, i) => ({
        ...v,
        key: `${v.network}-${i}`,
        approved: false,
      }));
      setVariants(state);
      setActiveTab(state[0].network);
      setStatus(`${state.length} drafts ready for review.`);
    } catch (err) {
      setStatus('');
      setError(err instanceof Error ? err.message : 'Generation failed.');
    } finally {
      setLoading(false);
    }
  }, [fetch, product, goal, tone, websiteUrl, count, networks]);

  const updateVariant = (key: string, text: string) =>
    setVariants((prev) =>
      prev.map((v) => (v.key === key ? { ...v, text } : v))
    );

  const approveVariant = (key: string) =>
    setVariants((prev) =>
      prev.map((v) => (v.key === key ? { ...v, approved: true } : v))
    );

  return (
    <div className="p-[24px] text-[#1c1b19]">
      <header className="max-w-[1100px] mx-auto mb-[28px]">
        <h1 className="text-[22px] m-0 mb-[6px] tracking-[-0.01em]">
          Generate with AI
        </h1>
        <p className="m-0 text-[#6b6a66] text-[14px] leading-[1.5]">
          Answer a few questions, then review every draft before anything is
          scheduled. Nothing is published from this page.
        </p>
        <CostBanner feature="generate" />
      </header>

      <main className="max-w-[1100px] mx-auto grid gap-[18px] grid-cols-1 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] items-start">
        <section className="bg-white border border-[#e2e0da] rounded-[12px] p-[18px_20px]">
          <h2 className="text-[12px] uppercase tracking-[0.06em] text-[#6b6a66] m-0 mb-[14px] font-semibold">
            Interview
          </h2>

          <div className="flex flex-col gap-[5px] mb-[14px]">
            <label className="text-[12.5px] font-semibold" htmlFor="product">
              Product
            </label>
            <input
              id="product"
              type="text"
              className="w-full text-[13.5px] p-[8px_10px] border border-[#e2e0da] rounded-[8px]"
              placeholder="e.g. Ember travel mug"
              value={product}
              onChange={(e) => setProduct(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-[5px] mb-[14px]">
            <label className="text-[12.5px] font-semibold" htmlFor="goal">
              Goal of the posts
            </label>
            <input
              id="goal"
              type="text"
              className="w-full text-[13.5px] p-[8px_10px] border border-[#e2e0da] rounded-[8px]"
              placeholder="e.g. drive pre-orders this week"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-[5px] mb-[14px]">
            <label className="text-[12.5px] font-semibold" htmlFor="tone">
              Tone{' '}
              <span className="text-[11.5px] text-[#6b6a66] font-normal">
                optional
              </span>
            </label>
            <input
              id="tone"
              type="text"
              className="w-full text-[13.5px] p-[8px_10px] border border-[#e2e0da] rounded-[8px]"
              placeholder="e.g. warm, plainspoken, a little playful"
              value={tone}
              onChange={(e) => setTone(e.target.value)}
            />
          </div>

          <fieldset className="border-0 m-0 mb-[14px] p-0 flex flex-col gap-[6px]">
            <legend className="text-[12.5px] font-semibold p-0">
              Networks
            </legend>
            <div className="flex flex-wrap gap-[8px]">
              {NETWORKS.map((n) => {
                const checked = networks.includes(n.value);
                return (
                  <label
                    key={n.value}
                    className="text-[13px] inline-flex items-center gap-[6px] py-[6px] px-[10px] border border-[#e2e0da] rounded-full cursor-pointer bg-white"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleNetwork(n.value)}
                    />
                    <span
                      style={{
                        color: checked ? '#b4552f' : undefined,
                        fontWeight: checked ? 600 : undefined,
                      }}
                    >
                      {n.label}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="flex flex-col gap-[5px] mb-[14px] max-w-[180px]">
            <label className="text-[12.5px] font-semibold" htmlFor="count">
              Variants per network
            </label>
            <input
              id="count"
              type="number"
              min={1}
              max={10}
              className="w-full text-[13.5px] p-[8px_10px] border border-[#e2e0da] rounded-[8px]"
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
            />
          </div>

          <div className="flex flex-col gap-[5px] mb-[14px]">
            <label className="text-[12.5px] font-semibold" htmlFor="websiteUrl">
              Product website{' '}
              <span className="text-[11.5px] text-[#6b6a66] font-normal">
                optional, used as source facts and link
              </span>
            </label>
            <input
              id="websiteUrl"
              type="url"
              className="w-full text-[13.5px] p-[8px_10px] border border-[#e2e0da] rounded-[8px]"
              placeholder="https://example.com/product"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
            />
          </div>

          <div className="flex gap-[10px] flex-wrap items-center mt-[6px]">
            <button
              type="button"
              disabled={loading}
              onClick={submit}
              className="text-[13px] font-semibold py-[8px] px-[14px] rounded-[8px] border border-[#b4552f] bg-[#b4552f] text-white disabled:opacity-50"
            >
              Generate drafts
            </button>
            {status && (
              <span className="text-[12.5px] text-[#6b6a66]" role="status">
                {status}
              </span>
            )}
            {error && (
              <span className="text-[12.5px] text-[#b4552f]" role="status">
                {error}
              </span>
            )}
          </div>

          {notice && (
            <p className="text-[12.5px] text-[#b4552f] mt-[12px] p-[10px] bg-[#f2e2d8] rounded-[8px]">
              {notice}
            </p>
          )}
        </section>

        <section className="bg-white border border-[#e2e0da] rounded-[12px] p-[18px_20px]">
          <h2 className="text-[12px] uppercase tracking-[0.06em] text-[#6b6a66] m-0 mb-[14px] font-semibold">
            Output review
          </h2>
          {grouped.order.length === 0 ? (
            <p className="text-[13px] text-[#6b6a66]">
              Drafts appear here. Edit any of them before you approve.
            </p>
          ) : (
            <>
              <div className="flex gap-[4px] border-b border-[#e2e0da] mb-[12px] flex-wrap">
                {grouped.order.map((network) => (
                  <button
                    key={network}
                    type="button"
                    role="tab"
                    onClick={() => setActiveTab(network)}
                    className="text-[12.5px] py-[6px] px-[10px] border-0 bg-transparent cursor-pointer font-medium border-b-2"
                    style={{
                      color: activeTab === network ? '#b4552f' : '#6b6a66',
                      borderBottomColor:
                        activeTab === network ? '#b4552f' : 'transparent',
                    }}
                  >
                    {label(network)} ({grouped.groups[network].length})
                  </button>
                ))}
              </div>
              {grouped.order.map((network) =>
                activeTab === network ? (
                  <div key={network}>
                    {grouped.groups[network].map((v) => (
                      <VariantCard
                        key={v.key}
                        variant={v}
                        onChange={(text) => updateVariant(v.key, text)}
                        onApprove={() => approveVariant(v.key)}
                      />
                    ))}
                  </div>
                ) : null
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
};
