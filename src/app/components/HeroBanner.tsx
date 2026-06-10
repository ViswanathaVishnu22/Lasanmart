import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { api, type ApiOffer } from "../../lib/apiClient";

export default function HeroBanner() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [offers, setOffers] = useState<ApiOffer[]>([]);

  useEffect(() => {
    api
      .getOffers()
      .then(({ offers: data }) => setOffers(data))
      .catch(() => setOffers([]));
  }, []);

  useEffect(() => {
    if (offers.length === 0) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % offers.length);
    }, 4000);

    return () => clearInterval(interval);
  }, [offers.length]);

  useEffect(() => {
    if (currentIndex >= offers.length) {
      setCurrentIndex(0);
    }
  }, [offers.length, currentIndex]);

  if (offers.length === 0) {
    return null;
  }

  const current = offers[currentIndex];

  return (
    <div className="relative h-40 overflow-hidden rounded-3xl">
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0, x: 100 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -100 }}
          transition={{ duration: 0.5 }}
          className="absolute inset-0"
        >
          <div className={`h-full bg-gradient-to-r ${current.backgroundColor} text-white p-6 flex flex-col justify-center rounded-3xl`}>
            <h3 className="text-2xl font-bold mb-2">{current.heading}</h3>
            <p className="text-sm text-white/90 mb-4">{current.description}</p>
            <button className="self-start px-6 py-2 bg-white text-blue-600 rounded-full font-semibold text-sm">
              {current.buttonText}
            </button>
          </div>
        </motion.div>
      </AnimatePresence>

      {offers.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-10">
          {offers.map((offer, index) => (
            <button
              key={offer.id}
              onClick={() => setCurrentIndex(index)}
              className={`h-2 rounded-full transition-all ${
                index === currentIndex ? "w-8 bg-white" : "w-2 bg-white/50"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
