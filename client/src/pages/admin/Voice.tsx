import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { motion } from 'framer-motion';
import {
  Plus,
  Mic,
  Trash2,
  Power,
  PowerOff,
  ExternalLink,
  Phone,
  MessageSquare,
  HelpCircle,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAdminToken } from '@/hooks/admin/useAdminToken';
import {
  type VoiceAgent,
  type VoicePurpose,
  useVoiceAgents,
  useCreateVoiceAgent,
  useUpdateVoiceAgent,
  useDeleteVoiceAgent,
} from '@/hooks/admin/useVoiceAgents';

const PURPOSE: Record<VoicePurpose, { label: string; icon: typeof Mic; color: string }> = {
  bestellung: { label: 'Bestellung', icon: Mic, color: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  reklamation: { label: 'Reklamation', icon: MessageSquare, color: 'bg-red-500/15 text-red-300 border-red-500/30' },
  beratung: { label: 'Beratung', icon: HelpCircle, color: 'bg-blue-500/15 text-blue-300 border-blue-500/30' },
  allgemein: { label: 'Allgemein', icon: Sparkles, color: 'bg-purple-500/15 text-purple-300 border-purple-500/30' },
  custom: { label: 'Custom', icon: Phone, color: 'bg-white/10 text-white/70 border-white/20' },
};

function CreateDialog({ token }: { token: string | null }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [purpose, setPurpose] = useState<VoicePurpose>('bestellung');
  const [elevenlabsAgentId, setAgentId] = useState('');
  const [systemPrompt, setPrompt] = useState('');
  const mut = useCreateVoiceAgent(token);

  async function submit() {
    try {
      const created = await mut.mutateAsync({
        name,
        purpose,
        elevenlabsAgentId: elevenlabsAgentId || undefined,
        systemPrompt: systemPrompt || undefined,
      });
      toast.success(`Agent "${created.name}" erstellt`);
      setOpen(false);
      setName('');
      setAgentId('');
      setPrompt('');
    } catch (e) {
      toast.error(`Fehler: ${(e as Error).message}`);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-purple-500 hover:bg-purple-600 gap-2">
          <Plus className="w-4 h-4" />
          Neuer Agent
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-neutral-950 border-white/10 text-white max-w-lg">
        <DialogHeader>
          <DialogTitle>Neuen Voice-Agent anlegen</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <div>
            <label className="text-xs text-white/50 mb-1.5 block">Name</label>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="z.B. Reklamations-Usta"
              className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-md text-sm focus:outline-none focus:border-purple-500/50"
            />
          </div>
          <div>
            <label className="text-xs text-white/50 mb-1.5 block">Zweck</label>
            <Select value={purpose} onValueChange={v => setPurpose(v as VoicePurpose)}>
              <SelectTrigger className="bg-black/40 border-white/10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-neutral-950 border-white/10">
                {Object.entries(PURPOSE).map(([k, m]) => (
                  <SelectItem key={k} value={k}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs text-white/50 mb-1.5 block">
              ElevenLabs Agent-ID (optional)
            </label>
            <input
              value={elevenlabsAgentId}
              onChange={e => setAgentId(e.target.value)}
              placeholder="z.B. m6IJOp9dy6wo8QBMrhwj"
              className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-md text-sm font-mono focus:outline-none focus:border-purple-500/50"
            />
            <p className="text-[10px] text-white/40 mt-1.5">
              Aus ElevenLabs-Dashboard. Kann später ergänzt werden.
            </p>
          </div>
          <div>
            <label className="text-xs text-white/50 mb-1.5 block">
              System-Prompt (optional)
            </label>
            <textarea
              value={systemPrompt}
              onChange={e => setPrompt(e.target.value)}
              rows={4}
              placeholder="Du bist ein freundlicher Bestell-Assistent für Calwer Kebap …"
              className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-md text-sm focus:outline-none focus:border-purple-500/50 resize-none"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Abbrechen
          </Button>
          <Button
            className="bg-purple-500 hover:bg-purple-600"
            disabled={mut.isPending || !name}
            onClick={submit}
          >
            {mut.isPending ? 'Erstellt …' : 'Erstellen'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AgentCard({ agent, token }: { agent: VoiceAgent; token: string | null }) {
  const update = useUpdateVoiceAgent(token);
  const del = useDeleteVoiceAgent(token);
  const meta = PURPOSE[agent.purpose];
  const Icon = meta.icon;

  return (
    <motion.div layout initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
      <Card className={`bg-white/[0.02] border-white/10 p-5 ${!agent.active && 'opacity-50'}`}>
        <div className="flex items-start justify-between gap-4 mb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-10 h-10 rounded-lg ${meta.color} border flex items-center justify-center shrink-0`}>
              <Icon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-medium text-sm truncate">{agent.name}</h3>
              <div className="flex items-center gap-2 mt-0.5">
                <Badge className={`${meta.color} border text-[10px] h-5`}>{meta.label}</Badge>
                {agent.active ? (
                  <span className="text-[10px] text-emerald-400/80 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Aktiv
                  </span>
                ) : (
                  <span className="text-[10px] text-white/40">Deaktiviert</span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => update.mutate({ id: agent.id, patch: { active: !agent.active } })}
              title={agent.active ? 'Deaktivieren' : 'Aktivieren'}
            >
              {agent.active ? <PowerOff className="w-3.5 h-3.5" /> : <Power className="w-3.5 h-3.5" />}
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="sm" variant="ghost" title="Löschen">
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="bg-neutral-950 border-white/10 text-white">
                <AlertDialogHeader>
                  <AlertDialogTitle>Agent löschen?</AlertDialogTitle>
                  <AlertDialogDescription className="text-white/60">
                    "{agent.name}" wird unwiderruflich gelöscht. Bestehende Gesprächs-Historie
                    bleibt erhalten, die Zuordnung zum Agent wird auf NULL gesetzt.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Abbrechen</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-red-500 hover:bg-red-600"
                    onClick={async () => {
                      await del.mutateAsync(agent.id);
                      toast.success(`Agent "${agent.name}" gelöscht`);
                    }}
                  >
                    Löschen
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        {agent.elevenlabsAgentId ? (
          <div className="flex items-center gap-2 text-[10px] text-white/40 mb-3 font-mono">
            <span className="text-white/60">ElevenLabs:</span>
            {agent.elevenlabsAgentId}
          </div>
        ) : (
          <div className="text-[10px] text-yellow-500/70 mb-3">
            ⚠ Noch keine ElevenLabs-Agent-ID hinterlegt — Agent kann nicht gesprochen werden.
          </div>
        )}

        {agent.systemPrompt && (
          <div className="text-xs text-white/50 bg-black/40 rounded p-2 mt-2 line-clamp-3">
            {agent.systemPrompt}
          </div>
        )}

        <div className="flex gap-2 mt-3 pt-3 border-t border-white/5">
          <a href="/" target="_blank" rel="noreferrer">
            <Button size="sm" variant="outline" className="border-white/10 gap-1.5">
              <ExternalLink className="w-3 h-3" />
              Live testen
            </Button>
          </a>
        </div>
      </Card>
    </motion.div>
  );
}

export function Voice() {
  const { token } = useAdminToken();
  const { data: agents, isLoading, isError, error, refetch } = useVoiceAgents(token);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight mb-1">Voice-Agents</h2>
          <p className="text-sm text-white/50">
            Mehrere parallele KI-Usta-Agents mit unterschiedlichem Zweck. Gesprächs-Historie,
            Telefon-Anbindung und Live-Monitoring folgen in Phase 2/3.
          </p>
        </div>
        <CreateDialog token={token} />
      </div>

      <Card className="p-4 bg-purple-500/5 border-purple-500/20">
        <div className="flex items-start gap-3">
          <Mic className="w-5 h-5 text-purple-300 shrink-0 mt-0.5" />
          <div className="text-xs text-purple-200/70 space-y-1">
            <p className="font-medium text-purple-100">Phase 1 aktiv — Agent-Verwaltung</p>
            <p>
              Kunden-Anrufe laufen aktuell über den ersten aktiven Agent mit ElevenLabs-ID. Phase 2
              (Multi-Agent-Routing + Webhook-Events) braucht einen ELEVENLABS_API_KEY in .env. Phase 3
              (parallele Telefonleitungen) braucht einen Twilio-Account.
            </p>
          </div>
        </div>
      </Card>

      {isLoading ? (
        <Card className="p-12 text-center bg-white/[0.02] border-white/10 text-white/40 text-sm">
          Lade Agents …
        </Card>
      ) : isError ? (
        // PA-0 Admin Control Center (2026-11-15): dieselbe Lücke wie im Menü-Editor —
        // /api/admin/voice/agents liest ausschließlich aus Supabase; ein Fehler sah
        // vorher identisch aus wie "noch keine Agents angelegt". Das ist eine Lüge,
        // wenn in Wirklichkeit nur die Datenquelle nicht erreichbar ist.
        <Card className="p-12 text-center bg-red-500/5 border-red-500/20">
          <AlertTriangle className="w-8 h-8 text-red-400 mx-auto mb-3" />
          <p className="text-sm font-medium text-red-300">Agents nicht erreichbar</p>
          <p className="text-xs text-white/40 mt-1 max-w-md mx-auto">
            {(error as Error | undefined)?.message ?? 'Unbekannter Fehler'} — das ist nicht
            dasselbe wie „noch keine Agents konfiguriert".
          </p>
          <Button size="sm" variant="outline" className="mt-4 border-white/10" onClick={() => refetch()}>
            Erneut versuchen
          </Button>
        </Card>
      ) : !agents || agents.length === 0 ? (
        <Card className="p-16 text-center bg-white/[0.02] border-white/10">
          <Mic className="w-8 h-8 text-white/20 mx-auto mb-3" />
          <p className="text-sm text-white/50">Noch keine Agents konfiguriert</p>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {agents.map(agent => (
            <AgentCard key={agent.id} agent={agent} token={token} />
          ))}
        </div>
      )}
    </div>
  );
}
