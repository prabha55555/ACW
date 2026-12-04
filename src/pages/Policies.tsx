import { PageHero } from '../components/ui';
import { useContent } from '../lib/content';
import { parseSections } from '../lib/contentRegistry';

type Kind = 'shipping' | 'returns' | 'privacy' | 'terms' | 'cookies';
const TITLES: Record<Kind, string> = { shipping: 'Shipping policy', returns: 'Returns, exchange & cancellation', privacy: 'Privacy policy', terms: 'Terms & conditions', cookies: 'Cookies policy' };

export default function Policies({ kind }: { kind: Kind }) {
  const sections = parseSections(useContent(`policy_${kind}`));
  return (
    <>
      <PageHero eyebrow="Policies" title={TITLES[kind]} />
      <div className="container-x max-w-3xl space-y-6 pb-8">
        {sections.map(({ h, t }) => <section key={h} className="glass rounded-2xl p-6"><h2 className="font-display text-lg font-semibold">{h}</h2><p className="mt-2 whitespace-pre-line leading-relaxed text-ink-600">{t}</p></section>)}
      </div>
    </>
  );
}
