import { PageHero } from '../components/ui';
import EnquiryForm from '../components/EnquiryForm';
import { Reveal } from '../components/motion';
import { useSeo } from '../lib/seo';

export default function BulkEnquiry() {
  useSeo({ title: 'Bulk orders', description: 'Bulk T-shirts, gym wear and uniforms with custom printing and embroidery. Share your requirement and we will send a quotation.' });
  return (
    <>
      <PageHero eyebrow="Bulk orders" title="Volume orders, better pricing">For companies, schools, sports teams and resellers. Share your requirement below. It is emailed straight to our sales team and we will reply with a quotation.</PageHero>
      <div className="container-x pb-8"><Reveal><EnquiryForm kind="bulk" title="Bulk enquiry" /></Reveal></div>
    </>
  );
}
