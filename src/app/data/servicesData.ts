export const categoriesData = [
  {
    id: 1,
    name: "Digital Marketing",
    icon: "TrendingUp",
    color: "bg-purple-600",
    services: [
      "Social Media Management",
      "Instagram Growth",
      "Facebook Ads",
      "Google Ads",
      "SEO Services",
      "Local SEO (Google Business Profile)",
      "Content Marketing",
      "Email Marketing",
      "WhatsApp Marketing",
      "Funnel Building",
    ],
  },
  {
    id: 2,
    name: "Design & Branding",
    icon: "Palette",
    color: "bg-pink-600",
    services: [
      "Logo Design",
      "Brand Identity Kit",
      "Poster Design",
      "Social Media Creatives",
      "Packaging Design",
      "Menu Design (Restaurants)",
      "Brochure & Flyers",
      "Canva Template Design",
    ],
  },
  {
    id: 3,
    name: "Photo & Video Production",
    icon: "Camera",
    color: "bg-blue-600",
    services: [
      "Product Photography",
      "Food Photography",
      "Real Estate Shoots",
      "Reels & Short Videos",
      "YouTube Video Production",
      "Ad Shoot (Commercial Ads)",
      "Drone Shoots",
      "Video Editing",
    ],
  },
  {
    id: 4,
    name: "Social Media Content",
    icon: "Share2",
    color: "bg-green-600",
    services: [
      "Daily Post Creation",
      "Reel Creation",
      "Caption Writing",
      "Hashtag Strategy",
      "Content Calendar Planning",
    ],
  },
  {
    id: 5,
    name: "Website & App Development",
    icon: "Code",
    color: "bg-indigo-600",
    services: [
      "Business Website",
      "E-commerce Website",
      "Landing Pages",
      "Mobile App Development",
      "UI/UX Design",
      "Website Maintenance",
    ],
  },
  {
    id: 6,
    name: "Advertising & Promotion",
    icon: "Megaphone",
    color: "bg-red-600",
    services: [
      "Influencer Marketing",
      "Paid Campaign Management",
      "PR & Media Coverage",
      "YouTube Ads",
      "Lead Generation Campaigns",
    ],
  },
  {
    id: 7,
    name: "Business Support Services",
    icon: "Briefcase",
    color: "bg-yellow-600",
    services: [
      "Business Registration",
      "GST Services",
      "Legal Documentation",
      "Accounting Services",
      "Trademark Registration",
    ],
  },
  {
    id: 8,
    name: "E-commerce Support",
    icon: "ShoppingCart",
    color: "bg-orange-600",
    services: [
      "Amazon/Flipkart Setup",
      "Product Listing Optimization",
      "Catalog Design",
      "Order Management Setup",
    ],
  },
  {
    id: 9,
    name: "Local Business Services",
    icon: "Store",
    color: "bg-teal-600",
    services: [
      "Salon Marketing",
      "Restaurant Marketing",
      "Clinic/Hospital Marketing",
      "Real Estate Marketing",
      "School/College Promotions",
    ],
  },
  {
    id: 10,
    name: "Events & Promotions",
    icon: "PartyPopper",
    color: "bg-purple-500",
    services: [
      "Event Marketing",
      "Wedding Promotions",
      "Corporate Event Coverage",
      "Exhibition Promotions",
    ],
  },
  {
    id: 11,
    name: "Automation & Tools",
    icon: "Zap",
    color: "bg-cyan-600",
    services: [
      "CRM Setup",
      "Chatbot Development",
      "WhatsApp Automation",
      "Email Automation",
    ],
  },
  {
    id: 12,
    name: "Analytics & Reporting",
    icon: "BarChart",
    color: "bg-emerald-600",
    services: [
      "Performance Reports",
      "Ad Insights",
      "Competitor Analysis",
      "Growth Strategy Consulting",
    ],
  },
];

export const getServiceProviders = (serviceName: string) => {
  // Mock service providers data
  return [
    {
      id: 1,
      serviceName: serviceName,
      provider: "Digital Experts Inc.",
      rating: 4.8,
      reviews: 127,
      price: "₹15,000",
      description: `Professional ${serviceName} service with proven results`,
      image: "https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=400&h=300&fit=crop",
    },
    {
      id: 2,
      serviceName: serviceName,
      provider: "Creative Studios",
      rating: 4.9,
      reviews: 89,
      price: "₹12,000",
      description: `Expert ${serviceName} solutions for your business`,
      image: "https://images.unsplash.com/photo-1611162616305-c69b3fa7fbe0?w=400&h=300&fit=crop",
    },
    {
      id: 3,
      serviceName: serviceName,
      provider: "Marketing Pro",
      rating: 4.7,
      reviews: 156,
      price: "₹18,000",
      description: `Get results with our ${serviceName} expertise`,
      image: "https://images.unsplash.com/photo-1432888622747-4eb9a8f2c293?w=400&h=300&fit=crop",
    },
  ];
};

const TRENDING_SERVICE_ALIASES: Record<string, string> = {
  "Google Ads Campaign": "Google Ads",
  "Website Development": "Business Website",
  "SEO Optimization": "SEO Services",
};

/** Resolves a service display name to `/business/service/{categoryId}-{index}` route id. */
export const findServicePathByName = (name: string): string | null => {
  const resolved = TRENDING_SERVICE_ALIASES[name] ?? name;
  for (const category of categoriesData) {
    const index = category.services.indexOf(resolved);
    if (index >= 0) return `${category.id}-${index}`;
  }
  return null;
};
