import { PageHero } from '../components/ui';
import EnquiryForm from '../components/EnquiryForm';
import { Reveal } from '../components/motion';
import ProcessScroll from '../components/ProcessScroll';

export default function CustomTshirts() {
  return (
    <>
      <PageHero eyebrow="Custom T-shirts" title="Design it. We'll make it.">All kinds of printing and embroidery on cotton, polyester, dry-fit and blended fabrics from 140 to 400 GSM. Minimum 30 pcs.</PageHero>
      <ProcessScroll />
      <div className="container-x pb-8">
        <Reveal><EnquiryForm kind="custom" title="Custom T-shirt enquiry" /></Reveal>
      </div>
    </>
  );
}
