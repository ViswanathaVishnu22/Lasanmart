export const POPULAR_BUNDLE_PLANS = "Popular Bundle Plans";

export interface BundlePlan {
  id: number;
  name: string;
  description: string;
  image: string;
  services: string[];
  popular?: boolean;
}

export const bundlePlansData: BundlePlan[] = [
  {
    id: 1,
    name: "Basic Plan",
    description: "Perfect for small businesses starting their digital journey",
    image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&h=400&fit=crop",
    services: [
      "Social media management (4 platforms) Facebook, Instagram, Youtube, whatsapp",
      "Comprehensive SEO optimization",
      "Bi Weekly performance reports",
      "Content creation (10 posts, 5 Reels) Customised reels editing",
      "Paid advertising management",
      "Camera Shoot - 1 AD video",
      "voice overs, conversational video, AI videos",
    ],
  },
  {
    id: 2,
    name: "Premium Plan",
    description: "Advanced marketing for growing businesses",
    image: "https://images.unsplash.com/photo-1553877522-43269d4ea984?w=800&h=400&fit=crop",
    services: [
      "Social media management (4 platforms) Facebook, Instagram, Youtube, whatsapp",
      "Advanced SEO optimization",
      "weekly performance reports",
      "Content Creation (5 posters, 15 Reels with thumbnails, 15 YT shorts)",
      "Paid Advertising Management",
      "Camera shoot",
      "Performance Marketing",
    ],
    popular: true,
  },
  {
    id: 3,
    name: "Brand Builder",
    description: "Complete brand building solution for established businesses",
    image: "https://images.unsplash.com/photo-1557804506-669a67965ba0?w=800&h=400&fit=crop",
    services: [
      "Social media management (5 platforms) Facebook, Instagram, Youtube, whatsapp, LinkedIn",
      "Advanced SEO optimization",
      "Weekly performance reports",
      "Content creation (20 posts, 15 Reels with thumbnails and 20 YT Shorts)",
      "Paid advertising management",
      "Camera Shoot, Drone Shoot",
      "Performance Marketing",
    ],
  },
  {
    id: 4,
    name: "Success Plan",
    description: "Comprehensive marketing with influencer reach",
    image: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=800&h=400&fit=crop",
    services: [
      "Social media management (4 platforms) Facebook, Instagram, Youtube, whatsapp",
      "Comprehensive SEO optimization",
      "Bi Weekly performance reports",
      "Content creation (15 posts, 10 Reels) Customised reels editing",
      "Paid advertising management",
      "Camera Shoot - 1 AD video",
      "Influencer, Music, Hook, Trending & voice overs, conversational video, AI videos",
    ],
  },
];

export const formatCartDate = (date: Date): string =>
  date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
