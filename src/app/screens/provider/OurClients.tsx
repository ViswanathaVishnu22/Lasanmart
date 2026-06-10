import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { ArrowLeft, Building2, Loader2, MapPin, Search, User } from "lucide-react";
import Card from "../../components/ui/Card";
import { listClients } from "../../../services/clientsService";
import type { ClientSummary } from "../../../types/team";
import { toast } from "sonner";

export default function OurClients() {
  const navigate = useNavigate();
  const [clients, setClients] = useState<ClientSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const rows = await listClients(search);
      setClients(rows);
    } catch {
      toast.error("Could not load clients");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const id = window.setTimeout(() => void load(), search ? 300 : 0);
    return () => window.clearTimeout(id);
  }, [load, search]);

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-40 bg-gradient-to-br from-primary to-purple-700 text-white shadow-md">
        <div className="px-4 pt-6 pb-6 safe-top">
          <div className="flex items-center gap-3 mb-4">
            <button onClick={() => navigate(-1)} className="p-2 hover:bg-white/10 rounded-xl transition">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-xl font-bold">Our Clients</h1>
          </div>
          <p className="text-white/80 text-sm mb-4">All registered business owners on LaSan Mart</p>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company, owner, or area..."
              className="w-full pl-12 pr-4 py-3 bg-white text-foreground rounded-2xl focus:outline-none focus:ring-2 focus:ring-white/50"
            />
          </div>
        </div>
      </div>

      <div className="px-4 py-6 space-y-3">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : clients.length === 0 ? (
          <Card className="p-8 text-center">
            <Building2 className="w-12 h-12 mx-auto mb-3 text-muted-foreground opacity-50" />
            <p className="text-muted-foreground">No clients found</p>
          </Card>
        ) : (
          clients.map((client) => (
            <Card
              key={client.uid}
              hover
              onClick={() => navigate(`/provider/our-clients/${client.uid}`)}
              className="p-4"
            >
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center shrink-0">
                  <Building2 className="w-6 h-6 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold truncate">{client.companyName}</h3>
                  <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
                    <User className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{client.ownerName}</span>
                  </p>
                  <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{client.area}</span>
                  </p>
                  {!client.profileCompleted && (
                    <span className="inline-block mt-2 text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                      Profile incomplete
                    </span>
                  )}
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
