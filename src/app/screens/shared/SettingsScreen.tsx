import { useState } from "react";
import { useNavigate } from "react-router";
import { ArrowLeft, ChevronRight } from "lucide-react";
import Card from "../../components/ui/Card";

export default function SettingsScreen() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState(true);
  const [emailUpdates, setEmailUpdates] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-gradient-to-br from-primary to-purple-700 text-white px-4 pt-6 pb-6">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-white/10 rounded-xl transition">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-bold">Settings</h1>
        </div>
      </div>

      <div className="px-4 py-6 space-y-6">
        <div>
          <h3 className="text-sm font-semibold text-muted-foreground mb-3 px-2">Notifications</h3>
          <Card className="divide-y divide-border">
            <div className="flex items-center justify-between p-4">
              <div>
                <h4 className="font-semibold mb-1">All Notifications</h4>
                <p className="text-sm text-muted-foreground">Enable all app notifications</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifications}
                  onChange={(e) => setNotifications(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-switch-background rounded-full peer peer-checked:bg-primary peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
              </label>
            </div>

            <div className="flex items-center justify-between p-4">
              <div>
                <h4 className="font-semibold mb-1">Email Updates</h4>
                <p className="text-sm text-muted-foreground">Receive updates via email</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={emailUpdates}
                  onChange={(e) => setEmailUpdates(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-switch-background rounded-full peer peer-checked:bg-primary peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
              </label>
            </div>

            <div className="flex items-center justify-between p-4">
              <div>
                <h4 className="font-semibold mb-1">Push Notifications</h4>
                <p className="text-sm text-muted-foreground">Receive push notifications</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={pushNotifications}
                  onChange={(e) => setPushNotifications(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-switch-background rounded-full peer peer-checked:bg-primary peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
              </label>
            </div>
          </Card>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-muted-foreground mb-3 px-2">Preferences</h3>
          <Card className="divide-y divide-border">
            <button className="w-full flex items-center justify-between p-4 hover:bg-accent transition">
              <div className="text-left">
                <h4 className="font-semibold mb-1">Language</h4>
                <p className="text-sm text-muted-foreground">English</p>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </button>

            <button className="w-full flex items-center justify-between p-4 hover:bg-accent transition">
              <div className="text-left">
                <h4 className="font-semibold mb-1">Currency</h4>
                <p className="text-sm text-muted-foreground">INR (₹)</p>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </button>

            <button className="w-full flex items-center justify-between p-4 hover:bg-accent transition">
              <div className="text-left">
                <h4 className="font-semibold mb-1">Theme</h4>
                <p className="text-sm text-muted-foreground">System Default</p>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </button>
          </Card>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-muted-foreground mb-3 px-2">About</h3>
          <Card className="divide-y divide-border">
            <button className="w-full flex items-center justify-between p-4 hover:bg-accent transition">
              <div className="text-left">
                <h4 className="font-semibold">App Version</h4>
              </div>
              <span className="text-sm text-muted-foreground">1.0.0</span>
            </button>

            <button className="w-full flex items-center justify-between p-4 hover:bg-accent transition">
              <div className="text-left">
                <h4 className="font-semibold">Terms of Service</h4>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </button>

            <button className="w-full flex items-center justify-between p-4 hover:bg-accent transition">
              <div className="text-left">
                <h4 className="font-semibold">Licenses</h4>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </button>
          </Card>
        </div>
      </div>
    </div>
  );
}
