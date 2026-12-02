import { useEffect, useRef, useState } from 'react';
import { staffFetch } from '@/lib/staffFetch';
import { useOrders, useUpdateOrderStatus } from '@/hooks/useOrders';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { motion } from 'framer-motion';
import { Bike, CheckCircle2, Navigation, MapPin, Wifi, WifiOff, Camera } from 'lucide-react';

type DriverPos = {
  orderId: number;
  orderNumber: string;
  lat: number;
  lng: number;
  customerName: string;
  deliveryAddress: string;
  ageSeconds: number;
};

type CameraStatus = { online: boolean; lastHeartbeatAgoMs: number | null };

function LiveMap({ positions }: { positions: DriverPos[] }) {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);

  useEffect(() => {
    if (!mapRef.current) return;

    // Leaflet dynamisch laden (kein API-Key nötig, OSM-Tiles)
    if (!leafletRef.current) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);

      const script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.onload = () => {
        const L = (window as any).L;
        const map = L.map(mapRef.current).setView([48.714, 8.739], 13);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap',
        }).addTo(map);
        // Restaurant-Marker
        L.marker([48.7147, 8.7397], {
          icon: L.divIcon({
            className: '',
            html: '<div style="background:#22c55e;color:#000;font-size:11px;font-weight:bold;padding:3px 6px;border-radius:6px;border:2px solid #fff;white-space:nowrap">🏠 Restaurant</div>',
            iconAnchor: [50, 10],
          }),
        }).addTo(map);
        leafletRef.current = map;
      };
      document.head.appendChild(script);
    }
  }, []);

  useEffect(() => {
    const L = (window as any).L;
    if (!leafletRef.current || !L) return;

    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];

    positions.forEach((p, i) => {
      const color = ['#f97316', '#3b82f6', '#a855f7', '#ec4899'][i % 4];
      const marker = L.marker([p.lat, p.lng], {
        icon: L.divIcon({
          className: '',
          html: `<div style="background:${color};color:#fff;font-size:10px;font-weight:bold;padding:3px 7px;border-radius:20px;border:2px solid #fff;white-space:nowrap">🛵 ${p.customerName}</div>`,
          iconAnchor: [40, 10],
        }),
      })
        .addTo(leafletRef.current)
        .bindPopup(
          `<b>${p.orderNumber}</b><br>${p.customerName}<br>${p.deliveryAddress}<br><small>vor ${p.ageSeconds}s aktualisiert</small>`,
        );
      markersRef.current.push(marker);
    });

    if (positions.length > 0 && leafletRef.current) {
      leafletRef.current.setView([positions[0].lat, positions[0].lng], 14);
    }
  }, [positions]);

  return (
    <div
      ref={mapRef}
      className="w-full h-64 rounded-xl overflow-hidden border border-white/10"
      style={{ zIndex: 0 }}
    />
  );
}

export function Fahrer() {
  const { data: orders } = useOrders();
  const updateStatus = useUpdateOrderStatus();
  const [driverPositions, setDriverPositions] = useState<DriverPos[]>([]);
  const [cameraStatus, setCameraStatus] = useState<CameraStatus | null>(null);

  // P0 Order Type + Pickup Workflow (2026-11-15): Pickup-Orders haben keinen Fahrer —
  // vorher landete JEDE Order mit diesem Status hier, unabhängig vom orderType, weil
  // nur nach status gefiltert wurde. 'ready' zusätzlich aufgenommen, seit "Bereit" ein
  // eigener Schritt vor "Fahrer übernimmt" ist (siehe shared/orderStatus.ts).
  const active = orders?.filter(o =>
    o.orderType === 'delivery' &&
    (o.status === 'delivering' || o.status === 'confirmed' || o.status === 'preparing' || o.status === 'ready'),
  ) ?? [];
  const onTheRoad = active.filter(o => o.status === 'delivering');

  // GPS-Positionen alle 8 Sekunden pollen
  useEffect(() => {
    const fetchPositions = () => {
      staffFetch('/api/fahrer/locations')
        .then(r => r.json())
        .then(setDriverPositions)
        .catch(() => {});
    };
    fetchPositions();
    const id = setInterval(fetchPositions, 8_000);
    return () => clearInterval(id);
  }, []);

  // Kamera-Status alle 15 Sekunden prüfen
  useEffect(() => {
    const fetchStatus = () => {
      fetch('/api/camera/status')
        .then(r => r.json())
        .then(setCameraStatus)
        .catch(() => {});
    };
    fetchStatus();
    const id = setInterval(fetchStatus, 15_000);
    return () => clearInterval(id);
  }, []);

  function openMaps(street: string, hn: string, city: string) {
    const q = encodeURIComponent(`${street} ${hn}, ${city}`);
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${q}`, '_blank');
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight mb-1">Fahrer & Lieferung</h2>
        <p className="text-sm text-white/50">
          {onTheRoad.length} unterwegs · {active.length} in Bearbeitung · {driverPositions.length} GPS-aktiv
        </p>
      </div>

      {/* Status-Row: GPS + Kamera */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="p-3 bg-blue-500/5 border-blue-500/20 flex items-center gap-3">
          <MapPin className={`w-4 h-4 shrink-0 ${driverPositions.length > 0 ? 'text-blue-400 animate-pulse' : 'text-white/30'}`} />
          <div>
            <div className="text-xs font-medium text-blue-200">GPS-Tracking</div>
            <div className="text-[10px] text-blue-200/60">
              {driverPositions.length > 0
                ? `${driverPositions.length} Fahrer online`
                : 'Keine aktiven Fahrer'}
            </div>
          </div>
        </Card>
        <Card className="p-3 bg-purple-500/5 border-purple-500/20 flex items-center gap-3">
          <Camera className={`w-4 h-4 shrink-0 ${cameraStatus?.online ? 'text-purple-400' : 'text-white/30'}`} />
          <div>
            <div className="text-xs font-medium text-purple-200">KI-Kamera</div>
            <div className="text-[10px] text-purple-200/60">
              {cameraStatus == null
                ? 'Prüfe Status…'
                : cameraStatus.online
                ? 'Online · Getränke werden überwacht'
                : 'Offline · Raspberry Pi nicht verbunden'}
            </div>
          </div>
          {cameraStatus != null && (
            cameraStatus.online
              ? <Wifi className="w-3.5 h-3.5 text-purple-400 ml-auto" />
              : <WifiOff className="w-3.5 h-3.5 text-white/30 ml-auto" />
          )}
        </Card>
      </div>

      {/* Live-Map */}
      <Card className="p-4 bg-white/[0.02] border-white/10 space-y-3">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-emerald-400" />
          <span className="text-sm font-medium">Live-Karte</span>
          {driverPositions.length > 0 && (
            <span className="ml-auto text-[10px] text-emerald-400 animate-pulse">● LIVE</span>
          )}
        </div>
        <LiveMap positions={driverPositions} />
        {driverPositions.length === 0 && (
          <p className="text-xs text-white/40 text-center">
            Sobald ein Fahrer mit Status "Unterwegs" GPS teilt, erscheint er hier.
          </p>
        )}
      </Card>

      {/* Aktive Bestellungen */}
      {active.length === 0 ? (
        <Card className="p-16 text-center bg-white/[0.02] border-white/10">
          <Bike className="w-8 h-8 text-white/20 mx-auto mb-3" />
          <p className="text-sm text-white/50">Keine aktiven Lieferungen</p>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-3">
          {active.map(order => {
            const gpsPos = driverPositions.find(p => p.orderId === order.id);
            return (
              <motion.div key={order.id} layout initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
                <Card className="p-4 bg-white/[0.02] border-white/10">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="text-sm font-medium">{order.customerName}</div>
                      <div className="text-xs text-white/50 mt-0.5">#{order.orderNumber}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      {gpsPos && (
                        <span className="text-[10px] text-blue-400 flex items-center gap-0.5">
                          <MapPin className="w-3 h-3" />
                          GPS
                        </span>
                      )}
                      <Badge className={
                        order.status === 'delivering'
                          ? 'bg-orange-500/15 text-orange-300 border border-orange-500/30'
                          : order.status === 'ready'
                          ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                          : 'bg-purple-500/15 text-purple-300 border border-purple-500/30'
                      }>
                        {order.status === 'delivering' ? 'Unterwegs' : order.status === 'ready' ? 'Bereit' : 'In Zubereitung'}
                      </Badge>
                    </div>
                  </div>
                  <div className="text-xs text-white/60 mb-3 font-mono">
                    {order.deliveryStreet} {order.deliveryHouseNumber}
                    <br />
                    {order.deliveryPostalCode} {order.deliveryCity}
                  </div>
                  {gpsPos && (
                    <div className="text-[10px] text-blue-300/70 mb-2 font-mono">
                      📍 {gpsPos.lat.toFixed(5)}, {gpsPos.lng.toFixed(5)} · vor {gpsPos.ageSeconds}s
                    </div>
                  )}
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 border-white/10 gap-1"
                      onClick={() => openMaps(order.deliveryStreet, order.deliveryHouseNumber, order.deliveryCity)}
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      Route
                    </Button>
                    {/* "Fahrer übernimmt → UNTERWEGS" (Mission Punkt 6) startet erst ab
                        'ready' ("Bereit"), nicht mehr direkt aus 'preparing' — die Küche
                        markiert über Orders.tsx erst "Bereit", bevor ein Fahrer losfährt. */}
                    {order.status === 'ready' && (
                      <Button
                        size="sm"
                        className="bg-orange-500 hover:bg-orange-600 flex-1 gap-1"
                        onClick={() => updateStatus.mutate({ orderId: order.id, status: 'delivering' })}
                      >
                        <Bike className="w-3.5 h-3.5" />
                        Abfahrt
                      </Button>
                    )}
                    {order.status === 'delivering' && (
                      <Button
                        size="sm"
                        className="bg-emerald-500 hover:bg-emerald-600 flex-1 gap-1"
                        onClick={() => updateStatus.mutate({ orderId: order.id, status: 'delivered' })}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Geliefert
                      </Button>
                    )}
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
