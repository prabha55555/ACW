import { motion } from 'framer-motion';
import { MessageCircle } from 'lucide-react';
import { useSite } from '../lib/content';

export default function WhatsAppButton() {
  const site = useSite();
  return (
    <motion.a href={site.wa('Hi Aureson Apparels, I would like to know more.')} target="_blank" rel="noreferrer" aria-label="Chat with us on WhatsApp"
      className="wa-float btn btn-primary fixed bottom-5 right-5 z-30 !rounded-full !p-4 shadow-red sm:bottom-6 sm:right-6"
      initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 1.2, type: 'spring', stiffness: 260, damping: 18 }}
      whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }}>
      <MessageCircle size={22} />
    </motion.a>
  );
}
