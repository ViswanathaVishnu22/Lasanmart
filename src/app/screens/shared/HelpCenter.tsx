import { useNavigate } from "react-router";
import { ArrowLeft, MessageCircle, Mail, Phone, ChevronRight } from "lucide-react";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";

export default function HelpCenter() {
  const navigate = useNavigate();

  const faqs = [
    { question: "How do I book a service?", category: "Booking" },
    { question: "What payment methods are accepted?", category: "Payment" },
    { question: "How do I track my project?", category: "Projects" },
    { question: "Can I cancel an enquiry?", category: "Enquiries" },
    { question: "How do refunds work?", category: "Payment" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-gradient-to-br from-primary to-purple-700 text-white px-4 pt-6 pb-6">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-white/10 rounded-xl transition">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-bold">Help Center</h1>
        </div>
      </div>

      <div className="px-4 py-6 space-y-6">
        <div>
          <h2 className="text-lg font-semibold mb-4">Contact Support</h2>
          <div className="grid grid-cols-1 gap-3">
            <Card hover className="p-4 flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center">
                <MessageCircle className="w-6 h-6 text-blue-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold">Live Chat</h3>
                <p className="text-sm text-muted-foreground">Chat with our support team</p>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </Card>

            <Card hover className="p-4 flex items-center gap-3">
              <div className="w-12 h-12 bg-green-100 rounded-2xl flex items-center justify-center">
                <Mail className="w-6 h-6 text-green-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold">Email Support</h3>
                <p className="text-sm text-muted-foreground">support@lasanmart.com</p>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </Card>

            <Card hover className="p-4 flex items-center gap-3">
              <div className="w-12 h-12 bg-orange-100 rounded-2xl flex items-center justify-center">
                <Phone className="w-6 h-6 text-orange-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold">Phone Support</h3>
                <p className="text-sm text-muted-foreground">+91 1800 123 4567</p>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </Card>
          </div>
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-4">Frequently Asked Questions</h2>
          <Card className="divide-y divide-border">
            {faqs.map((faq, index) => (
              <button
                key={index}
                className="w-full flex items-center justify-between p-4 hover:bg-accent transition text-left"
              >
                <div className="flex-1">
                  <h3 className="font-semibold text-sm mb-1">{faq.question}</h3>
                  <p className="text-xs text-muted-foreground">{faq.category}</p>
                </div>
                <ChevronRight className="w-5 h-5 text-muted-foreground" />
              </button>
            ))}
          </Card>
        </div>

        <Button fullWidth variant="outline">
          View All FAQs
        </Button>
      </div>
    </div>
  );
}
