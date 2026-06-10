import { useNavigate } from "react-router";
import { ArrowLeft, CheckCircle, Crown } from "lucide-react";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";

export default function SubscriptionPlans() {
  const navigate = useNavigate();

  const plans = [
    {
      name: "Starter",
      price: "₹9,999",
      period: "/month",
      description: "Perfect for small businesses starting their marketing journey",
      features: [
        "5 social media posts per week",
        "Basic SEO optimization",
        "Monthly performance report",
        "Email support",
      ],
      color: "bg-gray-600",
    },
    {
      name: "Growth",
      price: "₹24,999",
      period: "/month",
      description: "Ideal for growing businesses seeking comprehensive marketing",
      features: [
        "10 social media posts per week",
        "Advanced SEO & Google Ads",
        "Weekly performance reports",
        "Priority support",
        "Dedicated account manager",
        "Content strategy consultation",
      ],
      popular: true,
      color: "bg-primary",
    },
    {
      name: "Enterprise",
      price: "₹49,999",
      period: "/month",
      description: "Complete done-for-you marketing for established businesses",
      features: [
        "15 social media posts per week",
        "Full digital marketing suite",
        "Daily performance tracking",
        "24/7 premium support",
        "Senior account manager",
        "Monthly strategy planning",
        "Quarterly business review",
        "Custom campaigns",
      ],
      color: "bg-secondary",
    },
  ];

  return (
    <div className="min-h-screen bg-background pb-6">
      <div className="bg-gradient-to-br from-primary to-purple-700 text-white px-4 pt-6 pb-8">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-white/10 rounded-xl transition">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-bold">Subscription Plans</h1>
            <p className="text-sm text-white/80">Done-for-you marketing packages</p>
          </div>
        </div>
      </div>

      <div className="px-4 py-6 space-y-6">
        <Card className="p-6 bg-gradient-to-r from-primary to-purple-700 text-white text-center">
          <Crown className="w-12 h-12 mx-auto mb-3 text-secondary" />
          <h2 className="text-xl font-bold mb-2">All-in-One Marketing</h2>
          <p className="text-white/90 text-sm">
            Subscribe to a monthly plan and let experts handle all your marketing needs
          </p>
        </Card>

        {plans.map((plan) => (
          <Card
            key={plan.name}
            className={`p-6 relative overflow-hidden ${
              plan.popular ? "border-2 border-primary" : ""
            }`}
          >
            {plan.popular && (
              <div className="absolute top-0 right-0 bg-primary text-white px-4 py-1 text-xs font-semibold rounded-bl-2xl">
                Most Popular
              </div>
            )}
            <div className="flex items-start gap-4 mb-4">
              <div className={`${plan.color} w-12 h-12 rounded-2xl flex items-center justify-center shrink-0`}>
                <Crown className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold mb-1">{plan.name}</h3>
                <p className="text-sm text-muted-foreground mb-3">{plan.description}</p>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-primary">{plan.price}</span>
                  <span className="text-muted-foreground">{plan.period}</span>
                </div>
              </div>
            </div>

            <div className="space-y-3 mb-6">
              {plan.features.map((feature, index) => (
                <div key={index} className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
                  <span className="text-sm text-muted-foreground">{feature}</span>
                </div>
              ))}
            </div>

            <Button fullWidth variant={plan.popular ? "primary" : "outline"}>
              Subscribe Now
            </Button>
          </Card>
        ))}

        <Card className="p-6 bg-accent text-center">
          <h3 className="font-semibold mb-2">Need a Custom Plan?</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Contact our team for a tailored marketing solution for your business
          </p>
          <Button variant="outline">Contact Sales</Button>
        </Card>
      </div>
    </div>
  );
}
