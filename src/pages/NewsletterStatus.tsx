import { Link, useSearchParams } from 'react-router-dom';
import { PageHero } from '../components/ui';
import { useSeo } from '../lib/seo';

const MSG: Record<string, [string, string]> = {
  confirmed: ['You are subscribed', 'Thanks for confirming. A welcome email is on its way.'],
  unsubscribed: ['You are unsubscribed', 'You will not get any more offer emails from us. Order emails still reach you.'],
  invalid: ['This link did not work', 'It may have expired or been copied incorrectly. Please try subscribing again from the website footer.'],
};
export default function NewsletterStatus() {
  const [sp] = useSearchParams(); const [t, d] = MSG[sp.get('status') || ''] ?? MSG.invalid;
  useSeo({ title: t, noindex: true });
  return (<><PageHero eyebrow="Newsletter" title={t}>{d}</PageHero><div className="container-x pb-8 text-center"><Link to="/shop" className="btn btn-primary">Continue shopping</Link></div></>);
}
