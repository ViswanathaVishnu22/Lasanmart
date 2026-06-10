/** Common Indian cities for manual location selection. */
export const INDIAN_CITIES = [
  "Tirupati, Andhra Pradesh",
  "Hyderabad, Telangana",
  "Bangalore, Karnataka",
  "Chennai, Tamil Nadu",
  "Mumbai, Maharashtra",
  "Delhi, Delhi",
  "Pune, Maharashtra",
  "Kolkata, West Bengal",
  "Visakhapatnam, Andhra Pradesh",
  "Vijayawada, Andhra Pradesh",
  "Guntur, Andhra Pradesh",
  "Nellore, Andhra Pradesh",
  "Kurnool, Andhra Pradesh",
  "Warangal, Telangana",
  "Mysore, Karnataka",
  "Coimbatore, Tamil Nadu",
  "Madurai, Tamil Nadu",
  "Ahmedabad, Gujarat",
  "Surat, Gujarat",
  "Jaipur, Rajasthan",
] as const;

export const parseCityState = (label: string): { city: string; state: string } => {
  const parts = label.split(",").map((part) => part.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return { city: parts[0], state: parts.slice(1).join(", ") };
  }
  return { city: label.trim(), state: "" };
};

export const formatCityState = (city: string, state: string): string =>
  state ? `${city}, ${state}` : city;
