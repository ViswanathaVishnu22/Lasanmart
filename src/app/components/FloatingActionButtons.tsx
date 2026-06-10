import { useNavigate, useLocation } from "react-router";
import { motion } from "motion/react";
import { useState, useEffect } from "react";
import { MessageCircle } from "lucide-react";

/** LaSan Mart WhatsApp support — opens chat in WhatsApp app or web. */
const WHATSAPP_SUPPORT_E164 = "917032360404";

export default function FloatingActionButtons() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isNearBottom, setIsNearBottom] = useState(false);

  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const scrollHeight = document.documentElement.scrollHeight;
          const scrollTop = document.documentElement.scrollTop;
          const clientHeight = document.documentElement.clientHeight;

          // Check if user is within 200px of the bottom
          const distanceFromBottom = scrollHeight - scrollTop - clientHeight;
          const nearBottom = distanceFromBottom < 200;

          // Only update state if value actually changed
          setIsNearBottom(prev => prev !== nearBottom ? nearBottom : prev);

          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Hide on chat list and individual conversations — bottom nav already has Chat
  if (location.pathname.includes("/chat")) {
    return null;
  }

  // Detect if we're on business or provider route
  const isBusinessRoute = location.pathname.startsWith('/business');
  const baseRoute = isBusinessRoute ? '/business' : '/provider';

  const handleWhatsAppClick = () => {
    window.open(`https://wa.me/${WHATSAPP_SUPPORT_E164}`, "_blank", "noopener,noreferrer");
  };

  const handleCartClick = () => {
    navigate(`${baseRoute}/projects`);
  };

  const handleSelectServiceClick = () => {
    if (isBusinessRoute) {
      navigate("/business/marketplace");
    } else {
      navigate("/provider/leads");
    }
  };

  return (
    <>
      {/* Go to Cart and Select Service Buttons */}
      <motion.div
        className="fixed right-3 z-[60] flex flex-col gap-1.5 items-end"
        animate={{
          bottom: isNearBottom ? "320px" : "158px",
        }}
        transition={{ duration: 0.3 }}
      >
        {/* Go to Cart Button */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleCartClick}
          className="px-5 py-2 bg-[#E31837] text-white rounded-full shadow-xl font-semibold text-sm hover:bg-[#C41230] transition-colors inline-block"
        >
          Go to Cart
        </motion.button>

        {/* Select Service Button */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleSelectServiceClick}
          className="px-5 py-2 bg-[#E31837] text-white rounded-full shadow-xl font-semibold text-sm hover:bg-[#C41230] transition-colors inline-block"
        >
          Select Service
        </motion.button>
      </motion.div>

      {/* WhatsApp Support Button - Bottom Right Corner */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={handleWhatsAppClick}
        className="fixed right-4 z-[60] w-16 h-16 bg-[#25D366] rounded-full shadow-2xl flex items-center justify-center"
        animate={{
          bottom: isNearBottom ? "250px" : "88px",
        }}
        transition={{ duration: 0.3 }}
        aria-label="WhatsApp Support"
      >
        <MessageCircle className="w-8 h-8 text-white" />
      </motion.button>
    </>
  );
}
