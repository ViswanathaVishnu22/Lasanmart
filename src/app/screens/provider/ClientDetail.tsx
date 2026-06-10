import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { ArrowLeft, Building2, Loader2, Mail, MapPin, Phone, Globe } from "lucide-react";
import Card from "../../components/ui/Card";
import { getClientDetail } from "../../../services/clientsService";
import type { ClientDetail } from "../../../types/team";
import { toast } from "sonner";

export default function ClientDetailScreen() {
  const navigate = useNavigate();
  const { clientUid } = useParams();
  const [client, setClient] = useState<ClientDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!clientUid) return;
    (async () => {
      try {
        setLoading(true);
        const detail = await getClientDetail(clientUid);
        setClient(detail);
      } catch {
        toast.error("Could not load client profile");
        navigate("/provider/our-clients", { replace: true });
      } finally {
        setLoading(false);
      }
    })();
  }, [clientUid, navigate]);

  if (loading || !client) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const Field = ({ label, value }: { label: string; value?: string | null }) =>
    value ? (
      <div>
        <p className="text-xs text-muted-foreground mb-1">{label}</p>
        <p className="text-sm font-medium">{value}</p>
      </div>
    ) : null;

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="bg-gradient-to-br from-primary to-purple-700 text-white rounded-b-3xl">
        <div className="px-4 pt-6 pb-8 safe-top">
          <div className="flex items-center gap-3 mb-6">
            <button onClick={() => navigate(-1)} className="p-2 bg-white/20 rounded-xl">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-xl font-bold">Client Profile</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center overflow-hidden">
              {client.profileImage ? (
                <img src={client.profileImage} alt="" className="w-full h-full object-cover" />
              ) : (
                <Building2 className="w-8 h-8" />
              )}
            </div>
            <div>
              <h2 className="text-lg font-bold">{client.companyName}</h2>
              <p className="text-white/80 text-sm">{client.ownerName}</p>
              <p className="text-white/70 text-xs mt-1">{client.businessCategory || "Business owner"}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 py-6 space-y-4">
        <Card className="p-4 space-y-4">
          <h3 className="font-semibold">Contact</h3>
          <div className="space-y-3">
            <p className="text-sm flex items-center gap-2">
              <Phone className="w-4 h-4 text-muted-foreground" /> {client.phone}
            </p>
            {client.email && (
              <p className="text-sm flex items-center gap-2">
                <Mail className="w-4 h-4 text-muted-foreground" /> {client.email}
              </p>
            )}
            <p className="text-sm flex items-center gap-2">
              <MapPin className="w-4 h-4 text-muted-foreground" /> {client.area}
            </p>
          </div>
        </Card>

        <Card className="p-4 space-y-4">
          <h3 className="font-semibold">Business Details</h3>
          <div className="grid gap-4">
            <Field label="Address" value={client.address} />
            <Field label="City" value={client.city} />
            <Field label="State" value={client.state} />
            <Field label="Pincode" value={client.pincode} />
            <Field label="GST Number" value={client.gstNumber} />
            {client.website && (
              <p className="text-sm flex items-center gap-2">
                <Globe className="w-4 h-4 text-muted-foreground" />
                <a href={client.website} target="_blank" rel="noreferrer" className="text-primary underline">
                  {client.website}
                </a>
              </p>
            )}
          </div>
        </Card>

        {client.serviceAreas.length > 0 && (
          <Card className="p-4">
            <h3 className="font-semibold mb-3">Service Areas</h3>
            <div className="flex flex-wrap gap-2">
              {client.serviceAreas.map((area) => (
                <span key={area} className="px-3 py-1 bg-primary/10 text-primary text-sm rounded-full">
                  {area}
                </span>
              ))}
            </div>
          </Card>
        )}

        <Card className="p-4 space-y-2">
          <h3 className="font-semibold">Account</h3>
          <p className="text-sm text-muted-foreground">
            Signed up {new Date(client.signedUpAt).toLocaleDateString()}
          </p>
          <p className="text-sm">
            Profile status:{" "}
            <span className={client.profileCompleted ? "text-green-600 font-medium" : "text-amber-600 font-medium"}>
              {client.profileCompleted ? "Complete" : "Incomplete"}
            </span>
          </p>
        </Card>

        <button
          type="button"
          onClick={() => navigate(`/provider/chat/${client.uid}`)}
          className="w-full py-3 bg-primary text-white rounded-xl font-semibold"
        >
          Message Client
        </button>
      </div>
    </div>
  );
}
