import React from 'react';
import { MessageCircle } from 'lucide-react';
import { ADMIN_WHATSAPP_DISPLAY, ADMIN_WHATSAPP_URL } from '../constants/contact';

export default function Footer() {
  return (
    <footer className="border-t border-[#F0E1D2] bg-[#FFFDFB] py-5 px-6 text-center mt-auto">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-4 text-[11px] sm:text-xs text-[#77716B]">
        <span>Sistem Booking Sewa Kebaya By Ariegunarti</span>
        <span className="hidden sm:inline text-[#D9C3AE]">·</span>
        <a
          href={ADMIN_WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-semibold text-[#7A6549] hover:text-[#23201D] transition"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>WhatsApp Admin: {ADMIN_WHATSAPP_DISPLAY}</span>
        </a>
      </div>
    </footer>
  );
}
