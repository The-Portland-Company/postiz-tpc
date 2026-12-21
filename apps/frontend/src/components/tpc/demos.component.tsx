'use client';

import { FC, useCallback, useState } from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { mcpCall } from '@gitroom/frontend/components/tpc/mcp.client';
import { CostBanner } from '@gitroom/frontend/components/tpc/cost-banner.component';

interface DemoResult {
  id?: string;
  demoId?: string;
  shareUrl?: string;
  url?: string;
  status?: string;
  message?: string;
}

function normalise(data: any): DemoResult {
  if (typeof data === 'string') return { message: data };
  if (!data || typeof data !== 'object') return {};
  return {
    id: data.id || data.demoId,
    demoId: data.demoId || data.id,
    shareUrl: data.shareUrl || data.url,
    url: data.url,
    status: data.status,
    message: data.message,
  };
}

export const DemosComponent: FC = () => {
  const fetch = useFetch();

  const [title, setTitle] = useState('');
  const [productUrl, setProductUrl] = useState('');
  const [description, setDescription] = useState('');

  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [result, setResult] = useState<DemoResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [checking, setChecking] = useState(false);

  const shareUrl = result?.shareUrl || result?.url;
  const demoId = result?.id || result?.demoId;

  const submit = useCallback(async () => {
    setError('');
    setNotice('');
    if (!title.trim()) {
      setError('Enter a title.');
      return;
    }
    const args: Record<string, any> = { title: title.trim() };
    if (productUrl.trim()) args.url = productUrl.trim();

    setSubmitting(true);
    setStatus('Creating demo…');
    try {
      const data = await mcpCall(fetch, 'create_product_demo', args);
      const norm = normalise(data);
      // A credit-gate / informational message comes back as text with no demo.
      if (norm.message && !norm.shareUrl && !norm.url && !demoIdOf(norm)) {
        setResult(null);
        setNotice(norm.message);
        setStatus('');
      } else {
        setResult(norm);
        setNotice(norm.message || '');
        setStatus('Demo created.');
      }
    } catch (err) {
      setStatus('');
      setError(err instanceof Error ? err.message : 'Could not create the demo.');
    } finally {
      setSubmitting(false);
    }
  }, [fetch, title, productUrl]);

  const checkStatus = useCallback(async () => {
    if (!demoId) return;
    setError('');
    setChecking(true);
    setStatus('Checking status…');
    try {
      const data = await mcpCall(fetch, 'get_product_demo', { id: demoId });
      const norm = normalise(data);
      // Drop undefined keys so a partial status response can't wipe an
      // already-set share link.
      const defined = Object.fromEntries(
        Object.entries(norm).filter(([, v]) => v !== undefined)
      );
      setResult((prev) => ({ ...prev, ...defined }));
      setStatus('Status updated.');
      if (norm.message) setNotice(norm.message);
    } catch (err) {
      setStatus('');
      setError(err instanceof Error ? err.message : 'Could not fetch the demo.');
    } finally {
      setChecking(false);
    }
  }, [fetch, demoId]);

  return (
    <div className="p-[24px] text-[#1c1b19]">
      <div className="max-w-[880px] mx-auto flex flex-col gap-[20px]">
        <header>
          <h1 className="text-[22px] m-0 mb-[6px] tracking-[-0.01em]">
            Product demos
          </h1>
          <p className="m-0 text-[#6b6a66] text-[14px] leading-[1.5]">
            Describe a product and create an interactive click-through demo.
            Each demo uses 15 cents of AI credit.
          </p>
        </header>

        <CostBanner feature="demos" />

        <section className="bg-white border border-[#e2e0da] rounded-[12px] p-[22px]">
          <h2 className="text-[15px] m-0 mb-[14px]">New demo</h2>
          <div className="grid gap-[14px]">
            <label className="flex flex-col gap-[6px] text-[13px] text-[#6b6a66]">
              Title
              <input
                type="text"
                maxLength={120}
                className="text-[14px] text-[#1c1b19] p-[9px_11px] border border-[#e2e0da] rounded-[8px] bg-white"
                placeholder="e.g. Create a draft in TPC Social Poster"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
            <label className="flex flex-col gap-[6px] text-[13px] text-[#6b6a66]">
              Product URL
              <input
                type="url"
                className="text-[14px] text-[#1c1b19] p-[9px_11px] border border-[#e2e0da] rounded-[8px] bg-white"
                placeholder="https://example.com/product"
                value={productUrl}
                onChange={(e) => setProductUrl(e.target.value)}
              />
            </label>
            <label className="flex flex-col gap-[6px] text-[13px] text-[#6b6a66]">
              Description
              <textarea
                maxLength={1000}
                className="text-[14px] text-[#1c1b19] p-[9px_11px] border border-[#e2e0da] rounded-[8px] bg-white min-h-[88px] resize-y"
                placeholder="What should the demo walk through?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
            <div className="flex items-center gap-[12px] flex-wrap">
              <button
                type="button"
                disabled={submitting}
                onClick={submit}
                className="text-[14px] font-semibold py-[9px] px-[16px] border-0 rounded-[8px] bg-[#b4552f] text-white cursor-pointer disabled:opacity-55"
              >
                Create demo
              </button>
              <span className="text-[12px] text-[#6b6a66]">
                Metered: 15 cents per demo.
              </span>
            </div>
            {status && (
              <div className="text-[13px] text-[#6b6a66]" role="status" aria-live="polite">
                {status}
              </div>
            )}
            {error && (
              <div className="text-[13px] text-[#b4552f]" role="status" aria-live="polite">
                {error}
              </div>
            )}
            {notice && (
              <p className="text-[13px] text-[#b4552f] m-0 p-[10px] bg-[#f2e2d8] rounded-[8px]">
                {notice}
              </p>
            )}
          </div>
        </section>

        {result && (
          <section
            className="bg-white border border-[#e2e0da] rounded-[12px] p-[22px]"
            aria-labelledby="results-heading"
          >
            <h2 id="results-heading" className="text-[15px] m-0 mb-[14px]">
              Result
            </h2>
            <div className="flex gap-[10px] items-center flex-wrap text-[14px]">
              <span>Share link:</span>
              {shareUrl ? (
                <a
                  href={shareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#b4552f] break-all"
                >
                  {shareUrl}
                </a>
              ) : (
                <span className="text-[#6b6a66]">
                  Not ready yet (status: {result.status || 'pending'})
                </span>
              )}
              {demoId && (
                <button
                  type="button"
                  disabled={checking}
                  onClick={checkStatus}
                  className="text-[12.5px] py-[6px] px-[10px] border border-[#b4552f] rounded-[8px] bg-white text-[#b4552f] cursor-pointer disabled:opacity-55"
                >
                  Check status
                </button>
              )}
            </div>
            <div className="mt-[14px] aspect-[16/10] w-full border border-dashed border-[#e2e0da] rounded-[10px] bg-[#f6f5f2] flex items-center justify-center overflow-hidden">
              {shareUrl ? (
                <iframe
                  src={shareUrl}
                  title="Product demo preview"
                  allow="clipboard-write"
                  className="w-full h-full border-0"
                />
              ) : (
                <div className="text-[#6b6a66] text-[13px] text-center p-[16px]">
                  The demo preview will appear here.
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

function demoIdOf(r: DemoResult): string | undefined {
  return r.id || r.demoId;
}
