import { useState } from "react";
import { useNavigate } from "react-router";
import { ArrowLeft, Calendar } from "lucide-react";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";

export default function ProposalSystem() {
  const navigate = useNavigate();
  const [quotation, setQuotation] = useState("");
  const [timeline, setTimeline] = useState("");
  const [proposal, setProposal] = useState("");

  const handleSubmit = () => {
    navigate("/provider/leads");
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="bg-gradient-to-br from-primary to-purple-700 text-white px-4 pt-6 pb-6">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-white/10 rounded-xl transition">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-bold">Send Proposal</h1>
        </div>
      </div>

      <div className="px-4 py-6 space-y-6">
        <Card className="p-4">
          <h3 className="font-semibold mb-2">Lead Details</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Client:</span>
              <span className="font-semibold">Tech Startup Co.</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Service:</span>
              <span className="font-semibold">Social Media Management</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Budget:</span>
              <span className="font-semibold text-primary">₹15,000 - ₹20,000</span>
            </div>
          </div>
        </Card>

        <div>
          <h2 className="text-lg font-semibold mb-4">Your Quotation</h2>
          <Card className="p-4">
            <label className="block text-sm mb-2 text-foreground">Proposed Price</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">₹</span>
              <input
                type="number"
                value={quotation}
                onChange={(e) => setQuotation(e.target.value)}
                placeholder="18000"
                className="w-full pl-8 pr-4 py-3 bg-input-background border border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </Card>
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-4">Timeline</h2>
          <Card className="p-4">
            <label className="block text-sm mb-2 text-foreground">Delivery Time</label>
            <select
              value={timeline}
              onChange={(e) => setTimeline(e.target.value)}
              className="w-full px-4 py-3 bg-input-background border border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">Select timeline</option>
              <option value="1-week">1 Week</option>
              <option value="2-weeks">2 Weeks</option>
              <option value="1-month">1 Month</option>
              <option value="2-months">2 Months</option>
              <option value="3-months">3 Months</option>
            </select>
          </Card>
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-4">Proposal Details</h2>
          <Card className="p-4">
            <textarea
              value={proposal}
              onChange={(e) => setProposal(e.target.value)}
              placeholder="Describe your approach, methodology, deliverables, and why you're the best fit for this project..."
              rows={8}
              className="w-full px-4 py-3 bg-input-background border border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary resize-none"
            />
            <p className="text-xs text-muted-foreground mt-2">
              Tip: Include your experience, past work, and how you plan to achieve the client's goals
            </p>
          </Card>
        </div>

        <Card className="p-4 bg-primary/5 border-primary/20">
          <h3 className="font-semibold text-sm mb-2">Proposal Summary</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Your Quote:</span>
              <span className="font-bold text-primary">₹{quotation || "0"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Platform Fee (5%):</span>
              <span className="font-semibold">₹{quotation ? (Number(quotation) * 0.05).toFixed(0) : "0"}</span>
            </div>
            <div className="h-px bg-border" />
            <div className="flex justify-between">
              <span className="font-semibold">You'll Receive:</span>
              <span className="font-bold text-primary">
                ₹{quotation ? (Number(quotation) * 0.95).toFixed(0) : "0"}
              </span>
            </div>
          </div>
        </Card>
      </div>

      <div className="fixed bottom-20 left-0 right-0 bg-card border-t border-border p-4 z-30">
        <Button fullWidth onClick={handleSubmit}>
          Send Proposal
        </Button>
      </div>
    </div>
  );
}
