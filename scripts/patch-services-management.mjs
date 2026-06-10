import fs from "node:fs";

const path = "src/app/screens/provider/ServicesManagement.tsx";
let c = fs.readFileSync(path, "utf8");

c = c.replace(
  'import { useState } from "react";',
  'import { useEffect, useState } from "react";',
);

c = c.replace(
  'import { Plus, Edit2, Trash2, Menu, X, Home, Briefcase, AlertCircle, MessageSquare, Tag, Settings, User, LogOut, ChevronRight, Eye, EyeOff, CheckCircle, Upload } from "lucide-react";',
  'import { Plus, Edit2, Trash2, Menu, X, Home, Briefcase, AlertCircle, MessageSquare, Tag, Settings, User, LogOut, ChevronRight, Eye, EyeOff, CheckCircle, Upload, Loader2 } from "lucide-react";',
);

if (!c.includes("apiClient")) {
  c = c.replace(
    'import { useAuth } from "../../../hooks/useAuth";',
    `import { useAuth } from "../../../hooks/useAuth";
import { api, type ApiCatalogService } from "../../../lib/apiClient";
import { isImageIcon } from "../../../lib/catalogUtils";`,
  );
}

const seedPattern =
  /const \[categories, setCategories\] = useState<Category\[\]>\(\[[\s\S]*?\]\);\s*const \[services, setServices\] = useState<Service\[\]>\(\[[\s\S]*?\]\);/;

const replacement = `const [categories, setCategories] = useState<Category[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [savingCategory, setSavingCategory] = useState(false);
  const [savingService, setSavingService] = useState(false);

  const mapService = (s: ApiCatalogService): Service => ({
    id: s.id,
    name: s.name,
    categoryId: s.categoryId,
    description: s.description,
    image: s.imageUrl,
    packages: s.packages,
    isActive: s.isActive,
  });

  const loadCatalog = async () => {
    try {
      setLoadingCatalog(true);
      const [{ categories: catData }, { services: svcData }] = await Promise.all([
        api.getCatalogCategories(),
        api.getAllCatalogServices(),
      ]);
      setCategories(
        catData.map((cat) => ({
          id: cat.id,
          name: cat.name,
          icon: cat.icon,
          color: cat.color,
          isActive: cat.isActive,
        })),
      );
      setServices(svcData.map(mapService));
    } catch {
      toast.error("Could not load catalog.");
    } finally {
      setLoadingCatalog(false);
    }
  };

  useEffect(() => {
    void loadCatalog();
  }, []);`;

if (!seedPattern.test(c)) {
  console.error("seed pattern not found");
  process.exit(1);
}

c = c.replace(seedPattern, replacement);

fs.writeFileSync(path, c);
console.log("patched ServicesManagement seed removal");
