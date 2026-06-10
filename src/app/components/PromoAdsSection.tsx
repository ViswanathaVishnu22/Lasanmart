import { useEffect, useState } from "react";
import { api, type ApiAd } from "../../lib/apiClient";
import { openExternalUrl } from "../../lib/urlUtils";

export default function PromoAdsSection() {
  const [ads, setAds] = useState<ApiAd[]>([]);

  useEffect(() => {
    api
      .getAds()
      .then(({ ads: data }) => setAds(data))
      .catch(() => setAds([]));
  }, []);

  if (ads.length === 0) return null;

  return (
    <div className="space-y-3">
      {ads.map((ad) => (
        <button
          key={ad.id}
          type="button"
          onClick={() => openExternalUrl(ad.redirectUrl)}
          className="block w-full rounded-2xl sm:rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition"
          aria-label={`Open ad: ${ad.fileName}`}
        >
          <img
            src={ad.imageUrl}
            alt={ad.fileName}
            className="w-full h-36 sm:h-40 object-cover"
          />
        </button>
      ))}
    </div>
  );
}
