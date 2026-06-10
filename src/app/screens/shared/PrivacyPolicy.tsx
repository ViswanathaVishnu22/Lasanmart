import { useNavigate } from "react-router";
import { ArrowLeft } from "lucide-react";
import Card from "../../components/ui/Card";

export default function PrivacyPolicy() {
  const navigate = useNavigate();

  const sections = [
    {
      title: "Information We Collect",
      content: "We collect information you provide directly to us, such as when you create an account, book services, or communicate with service providers through our platform.",
    },
    {
      title: "How We Use Your Information",
      content: "We use the information we collect to provide, maintain, and improve our services, and to communicate with you about your enquiries and account.",
    },
    {
      title: "Information Sharing",
      content: "We share your information with service providers when you book their services. We do not sell your personal information to third parties.",
    },
    {
      title: "Data Security",
      content: "We implement appropriate security measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction.",
    },
    {
      title: "Your Rights",
      content: "You have the right to access, update, or delete your personal information at any time through your account settings or by contacting our support team.",
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-gradient-to-br from-primary to-purple-700 text-white px-4 pt-6 pb-6">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-white/10 rounded-xl transition">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-bold">Privacy Policy</h1>
        </div>
      </div>

      <div className="px-4 py-6 space-y-4">
        <Card className="p-6">
          <p className="text-sm text-muted-foreground mb-4">
            Last updated: May 13, 2026
          </p>
          <p className="text-sm text-muted-foreground">
            At LaSan Mart, we take your privacy seriously. This Privacy Policy explains how we collect,
            use, and protect your personal information when you use our platform.
          </p>
        </Card>

        {sections.map((section, index) => (
          <Card key={index} className="p-6">
            <h2 className="font-semibold mb-3">{section.title}</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {section.content}
            </p>
          </Card>
        ))}

        <Card className="p-6 bg-primary/5">
          <h3 className="font-semibold mb-2">Questions?</h3>
          <p className="text-sm text-muted-foreground mb-3">
            If you have any questions about this Privacy Policy, please contact us at:
          </p>
          <p className="text-sm font-semibold text-primary">privacy@lasanmart.com</p>
        </Card>
      </div>
    </div>
  );
}
