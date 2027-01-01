import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Globe, Navigation } from "lucide-react";

const NATIONAL_HUBS = [
  { name: "Delhi NCR Hub", lat: 28.6139, lng: 77.209, role: "Regional Food Bank" },
  { name: "Mumbai Metro Hub", lat: 19.076, lng: 72.8777, role: "Regional Food Bank" },
  { name: "Bengaluru Hub", lat: 12.9716, lng: 77.5946, role: "Tech Campus Cluster" },
  { name: "Hyderabad Hub", lat: 17.385, lng: 78.4867, role: "Institutional Caterer" },
  { name: "Chennai Hub", lat: 13.0827, lng: 80.2707, role: "Port & Processing Hub" },
  { name: "Ahmedabad Hub", lat: 23.0225, lng: 72.5714, role: "Agro FPU Cluster" },
  { name: "Jaipur Hub", lat: 26.9124, lng: 75.7873, role: "Community Kitchen" },
  { name: "Lucknow Hub", lat: 26.8467, lng: 80.9462, role: "Hostel Mess Network" },
  { name: "Pune Hub", lat: 18.5204, lng: 73.8567, role: "University Cluster" },
  { name: "Guwahati Hub", lat: 26.1445, lng: 91.7362, role: "Northeast Relay" },
];

const NATIONAL_CORRIDORS = [
  [[22.5761, 88.4337], [28.6139, 77.209]],
  [[22.5761, 88.4337], [19.076, 72.8777]],
  [[22.5761, 88.4337], [12.9716, 77.5946]],
  [[22.5761, 88.4337], [13.0827, 80.2707]],
  [[22.5761, 88.4337], [17.385, 78.4867]],
  [[22.5761, 88.4337], [26.1445, 91.7362]],
  [[28.6139, 77.209], [26.9124, 75.7873]],
  [[28.6139, 77.209], [26.8467, 80.9462]],
  [[19.076, 72.8777], [23.0225, 72.5714]],
  [[19.076, 72.8777], [18.5204, 73.8567]],
  [[12.9716, 77.5946], [17.385, 78.4867]],
  [[12.9716, 77.5946], [13.0827, 80.2707]],
];

function isDarkMode() {
  return typeof document !== "undefined" && document.documentElement.classList.contains("dark");
}

function getTileUrl(dark) {
  return dark
    ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
    : "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
}

export default function NetworkMap({ institutions = [], ngos = [], activePipeline = [] }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const tileRef = useRef(null);
  const layerGroupRef = useRef(null);
  const [viewScope, setViewScope] = useState("india"); // "india" | "hub"
  const [dark, setDark] = useState(isDarkMode);

  // Watch html.dark toggle so map basemap switches seamlessly with theme
  useEffect(() => {
    const observer = new MutationObserver(() => {
      setDark(isDarkMode());
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, []);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [22.4, 79.2],
      zoom: 4,
      minZoom: 3,
      maxZoom: 16,
      zoomControl: true,
      scrollWheelZoom: false,
      attributionControl: true,
    });

    tileRef.current = L.tileLayer(getTileUrl(isDarkMode()), {
      attribution: "&copy; OpenStreetMap &copy; CARTO",
      subdomains: "abcd",
      maxZoom: 19,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      tileRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Swap tile layer when dark/light mode changes
  useEffect(() => {
    if (!tileRef.current) return;
    tileRef.current.setUrl(getTileUrl(dark));
  }, [dark]);

  // Draw markers, corridors & active routes
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (viewScope === "india") {
      // National corridor dashed lines
      NATIONAL_CORRIDORS.forEach((coords) => {
        L.polyline(coords, {
          color: dark ? "#34d399" : "#059669",
          weight: 1.5,
          opacity: 0.45,
          dashArray: "5 5",
        }).addTo(group);
      });

      // Regional hub markers across India
      NATIONAL_HUBS.forEach((hub) => {
        L.circleMarker([hub.lat, hub.lng], {
          radius: 5.5,
          fillColor: "#10b981",
          color: "#ffffff",
          weight: 1.5,
          fillOpacity: 0.9,
        })
          .bindPopup(
            `<div style="font-size:12px;line-height:1.35"><strong>${hub.name}</strong><br/><span style="color:#059669">${hub.role}</span><br/><span style="font-size:10px;opacity:0.75">National Expansion Node</span></div>`
          )
          .addTo(group);
      });

      // Primary active cluster pulse marker
      if (institutions.length > 0) {
        const primary = institutions[0];
        L.circleMarker([primary.lat, primary.lng], {
          radius: 13,
          fillColor: "#22c55e",
          color: "#14532d",
          weight: 1.5,
          fillOpacity: 0.28,
        }).addTo(group);
        L.circleMarker([primary.lat, primary.lng], {
          radius: 7,
          fillColor: "#14532d",
          color: "#ffffff",
          weight: 2,
          fillOpacity: 1,
        })
          .bindPopup(
            `<div style="font-size:12px;line-height:1.35"><strong>Active Operations Hub</strong><br/>${institutions.length} Institutions · ${ngos.length} Verified NGOs<br/><span style="color:#059669;font-size:10px">Switch to Hub View for routes</span></div>`
          )
          .addTo(group);
      }

      map.flyTo([22.4, 79.2], 4, { duration: 0.6 });
    } else {
      const bounds = [];

      // Active delivery route polylines
      activePipeline
        .filter((b) => b.matched_ngo_id)
        .forEach((b) => {
          const inst = institutions.find((i) => i.id === b.institution_id);
          const ngo = ngos.find((n) => n.id === b.matched_ngo_id);
          if (!inst || !ngo) return;
          L.polyline(
            [
              [inst.lat, inst.lng],
              [ngo.lat, ngo.lng],
            ],
            {
              color: "#16a34a",
              weight: 2.5,
              dashArray: "6 5",
              opacity: 0.9,
            }
          ).addTo(group);
        });

      // Institution markers
      institutions.forEach((inst) => {
        if (typeof inst.lat !== "number" || typeof inst.lng !== "number") return;
        bounds.push([inst.lat, inst.lng]);
        L.circleMarker([inst.lat, inst.lng], {
          radius: 8,
          fillColor: "#14532d",
          color: "#ffffff",
          weight: 2,
          fillOpacity: 1,
        })
          .bindPopup(
            `<div style="font-size:12px;line-height:1.35"><strong>${inst.name}</strong><br/><span>${inst.type}</span><br/><span style="color:#059669;font-size:10px">${inst.location || ""}</span></div>`
          )
          .addTo(group);
      });

      // NGO & Compost markers
      ngos.forEach((ngo) => {
        if (typeof ngo.lat !== "number" || typeof ngo.lng !== "number") return;
        bounds.push([ngo.lat, ngo.lng]);
        const isCompost = ngo.id === "NGO-05";
        L.circleMarker([ngo.lat, ngo.lng], {
          radius: 7,
          fillColor: isCompost ? "#d97706" : "#22c55e",
          color: "#ffffff",
          weight: 2,
          fillOpacity: 0.95,
        })
          .bindPopup(
            `<div style="font-size:12px;line-height:1.35"><strong>${ngo.name}</strong><br/><span>${ngo.capacity_kg} kg cap · ${ngo.operating_hours}</span><br/><span style="color:${
              isCompost ? "#d97706" : "#059669"
            };font-size:10px">${isCompost ? "Compost / Biogas Zone" : "Verified NGO Partner"}</span></div>`
          )
          .addTo(group);
      });

      if (bounds.length > 0) {
        map.fitBounds(bounds, { padding: [30, 30], maxZoom: 13 });
      }
    }
  }, [viewScope, institutions, ngos, activePipeline, dark]);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-bold text-forest-950 dark:text-white">
            Network Map
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {viewScope === "india"
              ? "National food recovery & verified partner network across India"
              : "Active kitchen, NGO & compost routing with live pickup paths"}
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-emerald-900/15 bg-slate-100 p-0.5 text-[11px] font-semibold dark:border-emerald-500/20 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setViewScope("india")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition ${
              viewScope === "india"
                ? "bg-forest-900 text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-300"
            }`}
          >
            <Globe className="h-3 w-3" />
            India
          </button>
          <button
            type="button"
            onClick={() => setViewScope("hub")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition ${
              viewScope === "hub"
                ? "bg-forest-900 text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-300"
            }`}
          >
            <Navigation className="h-3 w-3" />
            Live Hub
          </button>
        </div>
      </div>

      <div className="relative z-0 overflow-hidden rounded-2xl border border-emerald-900/15 dark:border-emerald-500/25">
        <div ref={containerRef} className="h-72 w-full sm:h-80" />
      </div>

      <div className="flex flex-wrap gap-3 text-[11px] text-slate-600 dark:text-slate-300">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-forest-900 ring-1 ring-white/40" /> Kitchen / FPU
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 ring-1 ring-white/40" /> Verified NGO / Hub
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-600 ring-1 ring-white/40" /> Compost / Biogas
        </span>
      </div>
    </div>
  );
}
