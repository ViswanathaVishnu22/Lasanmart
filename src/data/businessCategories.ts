export interface BusinessCategory {
  name: string;
  subcategories: string[];
}

export const BUSINESS_CATEGORIES: BusinessCategory[] = [
  {
    name: "Food & Dining",
    subcategories: [
      "Restaurant",
      "Cafe",
      "Bakery",
      "Fast Food Center",
      "Ice Cream Parlour",
      "Juice Shop",
      "Sweet Shop",
      "Cloud Kitchen",
      "Catering Service",
      "Food Truck",
    ],
  },
  {
    name: "Education",
    subcategories: [
      "School",
      "College",
      "Coaching Center",
      "Tuition Center",
      "Training Institute",
      "Skill Development Center",
      "Library",
    ],
  },
  {
    name: "Accommodation",
    subcategories: [
      "Hotel",
      "Hostel",
      "PG (Paying Guest)",
      "Resort",
      "Homestay",
      "Lodge",
    ],
  },
  {
    name: "Shopping & Retail",
    subcategories: [
      "Supermarket",
      "Grocery Store",
      "Clothing Store",
      "Footwear Store",
      "Mobile Store",
      "Electronics Store",
      "Furniture Store",
      "Gift Shop",
      "Stationery Store",
      "Book Store",
      "Sports Store",
      "Toy Store",
      "Jewelry Store",
      "Pet Store",
    ],
  },
  {
    name: "Beauty & Fashion",
    subcategories: [
      "Beauty Parlour",
      "Salon",
      "Spa",
      "Makeup Studio",
      "Tattoo Studio",
      "Nail Studio",
      "Boutique",
    ],
  },
  {
    name: "Health & Fitness",
    subcategories: [
      "Gym",
      "Yoga Center",
      "Fitness Studio",
      "Physiotherapy Center",
      "Clinic",
      "Dental Clinic",
      "Pharmacy",
      "Diagnostic Center",
    ],
  },
  {
    name: "Entertainment",
    subcategories: [
      "Gaming Store",
      "Gaming Zone",
      "VR Arcade",
      "Movie Theater",
      "Event Hall",
      "Photography Studio",
      "Music Studio",
    ],
  },
  {
    name: "Automobile",
    subcategories: [
      "Car Showroom",
      "Bike Showroom",
      "EV Showroom",
      "Garage",
      "Car Wash",
      "Service Center",
      "Spare Parts Shop",
      "Tyre Shop",
    ],
  },
  {
    name: "Home & Services",
    subcategories: [
      "Interior Design",
      "Real Estate Office",
      "Hardware Store",
      "Electrical Shop",
      "Plumbing Service",
      "AC Repair Shop",
      "Home Cleaning Service",
    ],
  },
  {
    name: "Technology",
    subcategories: [
      "Computer Store",
      "Laptop Repair",
      "Mobile Repair",
      "Cyber Cafe",
      "Printing Shop",
      "Software Company",
    ],
  },
  {
    name: "Professional Services",
    subcategories: [
      "CA Office",
      "Lawyer Office",
      "Consultancy",
      "Marketing Agency",
      "Travel Agency",
      "Insurance Office",
    ],
  },
  {
    name: "Events & Rentals",
    subcategories: [
      "Wedding Planner",
      "Decoration Service",
      "Sound & Lighting Rental",
      "Vehicle Rental",
      "Camera Rental",
    ],
  },
  {
    name: "Others",
    subcategories: [
      "NGO",
      "Temple/Religious Place",
      "Community Hall",
      "Coworking Space",
      "Startup Office",
      "Manufacturing Unit",
    ],
  },
];

// Get all subcategories as flat list for search
export const getAllSubcategories = (): string[] => {
  return BUSINESS_CATEGORIES.flatMap(category => category.subcategories);
};

// Find category by subcategory
export const findCategoryBySubcategory = (subcategory: string): string | null => {
  const category = BUSINESS_CATEGORIES.find(cat =>
    cat.subcategories.includes(subcategory)
  );
  return category ? category.name : null;
};
