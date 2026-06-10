import { useState } from "react";
import { useNavigate } from "react-router";
import { ArrowLeft, Upload, Plus, X } from "lucide-react";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";

export default function ProfileSetup() {
  const navigate = useNavigate();
  const [skills, setSkills] = useState(["Social Media Marketing", "Content Writing"]);
  const [newSkill, setNewSkill] = useState("");

  const addSkill = () => {
    if (newSkill.trim()) {
      setSkills([...skills, newSkill.trim()]);
      setNewSkill("");
    }
  };

  const removeSkill = (index: number) => {
    setSkills(skills.filter((_, i) => i !== index));
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="bg-gradient-to-br from-primary to-purple-700 text-white px-4 pt-6 pb-6">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-white/10 rounded-xl transition">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-bold">Profile Setup</h1>
        </div>
      </div>

      <div className="px-4 py-6 space-y-6">
        <div>
          <h2 className="text-lg font-semibold mb-4">Profile Photo</h2>
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center">
                <span className="text-3xl">👤</span>
              </div>
              <div className="flex-1">
                <h4 className="font-semibold mb-1">Upload Photo</h4>
                <p className="text-xs text-muted-foreground mb-3">JPG or PNG, max 5MB</p>
                <Button size="sm" variant="outline">
                  <Upload className="w-4 h-4 mr-2" />
                  Choose File
                </Button>
              </div>
            </div>
          </Card>
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-4">Professional Details</h2>
          <Card className="p-4 space-y-4">
            <div>
              <label className="block text-sm mb-2 text-foreground">Business Name</label>
              <input
                type="text"
                placeholder="Enter your business name"
                className="w-full px-4 py-3 bg-input-background border border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="block text-sm mb-2 text-foreground">Bio</label>
              <textarea
                placeholder="Describe your expertise and experience..."
                rows={4}
                className="w-full px-4 py-3 bg-input-background border border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary resize-none"
              />
            </div>
            <div>
              <label className="block text-sm mb-2 text-foreground">Years of Experience</label>
              <select className="w-full px-4 py-3 bg-input-background border border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary">
                <option>Select experience</option>
                <option>Less than 1 year</option>
                <option>1-3 years</option>
                <option>3-5 years</option>
                <option>5+ years</option>
              </select>
            </div>
          </Card>
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-4">Skills & Services</h2>
          <Card className="p-4">
            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && addSkill()}
                placeholder="Add a skill"
                className="flex-1 px-4 py-2 bg-input-background border border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <Button onClick={addSkill} size="sm">
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {skills.map((skill, index) => (
                <div
                  key={index}
                  className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm flex items-center gap-2"
                >
                  {skill}
                  <button onClick={() => removeSkill(index)}>
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-4">Pricing Packages</h2>
          <Card className="p-4 space-y-4">
            <div>
              <label className="block text-sm mb-2 text-foreground">Basic Package Price</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">₹</span>
                <input
                  type="number"
                  placeholder="5000"
                  className="w-full pl-8 pr-4 py-3 bg-input-background border border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm mb-2 text-foreground">Standard Package Price</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">₹</span>
                <input
                  type="number"
                  placeholder="10000"
                  className="w-full pl-8 pr-4 py-3 bg-input-background border border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm mb-2 text-foreground">Premium Package Price</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">₹</span>
                <input
                  type="number"
                  placeholder="20000"
                  className="w-full pl-8 pr-4 py-3 bg-input-background border border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
          </Card>
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-4">Portfolio</h2>
          <Card className="p-4">
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="aspect-square bg-accent rounded-2xl flex items-center justify-center">
                <Upload className="w-8 h-8 text-muted-foreground" />
              </div>
              <div className="aspect-square bg-accent rounded-2xl flex items-center justify-center">
                <Upload className="w-8 h-8 text-muted-foreground" />
              </div>
            </div>
            <Button fullWidth variant="outline">
              <Upload className="w-4 h-4 mr-2" />
              Upload Portfolio Images
            </Button>
          </Card>
        </div>
      </div>

      <div className="fixed bottom-20 left-0 right-0 bg-card border-t border-border p-4 z-30">
        <Button fullWidth>Save Profile</Button>
      </div>
    </div>
  );
}
