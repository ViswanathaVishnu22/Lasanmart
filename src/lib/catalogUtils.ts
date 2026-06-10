/** Maps provider solid icon background to business home tile style. */
export const categoryTileClass = (color: string): string => {
  const map: Record<string, string> = {
    "bg-purple-600": "bg-purple-50 text-purple-600",
    "bg-pink-600": "bg-pink-50 text-pink-600",
    "bg-blue-600": "bg-blue-50 text-blue-600",
    "bg-green-600": "bg-green-50 text-green-600",
    "bg-indigo-600": "bg-indigo-50 text-indigo-600",
    "bg-red-600": "bg-red-50 text-red-600",
    "bg-yellow-600": "bg-yellow-50 text-yellow-600",
    "bg-orange-600": "bg-orange-50 text-orange-600",
    "bg-teal-600": "bg-teal-50 text-teal-600",
    "bg-cyan-600": "bg-cyan-50 text-cyan-600",
    "bg-emerald-600": "bg-emerald-50 text-emerald-600",
  };
  return map[color] ?? "bg-gray-50 text-gray-600";
};

/** Header gradient for category service list using provider color token. */
export const categoryHeaderClass = (color: string): string => {
  const map: Record<string, string> = {
    "bg-purple-600": "from-purple-600 to-purple-800",
    "bg-pink-600": "from-pink-600 to-pink-800",
    "bg-blue-600": "from-blue-600 to-blue-800",
    "bg-green-600": "from-green-600 to-green-800",
    "bg-indigo-600": "from-indigo-600 to-indigo-800",
    "bg-red-600": "from-red-600 to-red-800",
    "bg-yellow-600": "from-yellow-600 to-yellow-800",
    "bg-orange-600": "from-orange-600 to-orange-800",
    "bg-teal-600": "from-teal-600 to-teal-800",
    "bg-cyan-600": "from-cyan-600 to-cyan-800",
    "bg-emerald-600": "from-emerald-600 to-emerald-800",
  };
  return map[color] ?? "from-primary to-purple-700";
};

/** Highlighted section header row for provider services list grouped by category. */
export const categorySectionHeaderClass = (color: string): string => {
  const map: Record<string, string> = {
    "bg-purple-600": "bg-purple-50 border-purple-200",
    "bg-pink-600": "bg-pink-50 border-pink-200",
    "bg-blue-600": "bg-blue-50 border-blue-200",
    "bg-green-600": "bg-green-50 border-green-200",
    "bg-indigo-600": "bg-indigo-50 border-indigo-200",
    "bg-red-600": "bg-red-50 border-red-200",
    "bg-yellow-600": "bg-yellow-50 border-yellow-200",
    "bg-orange-600": "bg-orange-50 border-orange-200",
    "bg-teal-600": "bg-teal-50 border-teal-200",
    "bg-cyan-600": "bg-cyan-50 border-cyan-200",
    "bg-emerald-600": "bg-emerald-50 border-emerald-200",
  };
  return map[color] ?? "bg-gray-50 border-gray-200";
};

/** True when icon value is a data URL or http(s) image. */
export const isImageIcon = (icon: string): boolean =>
  icon.startsWith("data:image/") || icon.startsWith("http://") || icon.startsWith("https://");
