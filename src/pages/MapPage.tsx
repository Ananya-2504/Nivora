import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Search, MapPin, Loader2, Navigation, Brain } from 'lucide-react';
import { issuesApi } from '@/services/api';
import { smartSearch } from '@/services/ai';
import { filterByRadius, getUserLocation } from '@/utils/geo';
import type { Issue } from '@/types';
import { ISSUE_CATEGORIES, ISSUE_STATUSES } from '@/types';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const DEFAULT_CENTER: [number, number] = [40.7128, -74.006];

function MapComponent({
  issues,
  userLocation,
  mapCenter,
  getMarkerColor,
}: {
  issues: Issue[];
  userLocation: { lat: number; lng: number } | null;
  mapCenter: [number, number];
  getMarkerColor: (status: string) => string;
}) {
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const userMarkerRef = useRef<L.CircleMarker | null>(null);

  useEffect(() => {
    if (!mapRef.current && containerRef.current) {
      mapRef.current = L.map(containerRef.current).setView(mapCenter, 13);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
      }).addTo(mapRef.current);
    }
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.setView(mapCenter, mapRef.current.getZoom());
    }
  }, [mapCenter]);

  useEffect(() => {
    if (!mapRef.current) return;

    mapRef.current.eachLayer((layer) => {
      if (layer instanceof L.Marker || layer instanceof L.CircleMarker) {
        mapRef.current?.removeLayer(layer);
      }
    });

    if (userLocation) {
      userMarkerRef.current = L.circleMarker([userLocation.lat, userLocation.lng], {
        radius: 8,
        fillColor: '#3b82f6',
        color: '#fff',
        weight: 2,
        fillOpacity: 1,
      }).addTo(mapRef.current);
      userMarkerRef.current.bindPopup('You are here');
    }

    issues.forEach((issue) => {
      if (issue.latitude && issue.longitude) {
        const marker = L.marker([issue.latitude, issue.longitude]).addTo(mapRef.current!);
        const popupContent = document.createElement('div');
        popupContent.innerHTML = `
          <div class="min-w-[200px]">
            <h3 class="font-medium text-neutral-900 mb-1">${issue.title}</h3>
            <p class="text-sm text-neutral-600 mb-2">${issue.address || ''}</p>
            <div class="flex gap-1 mb-2">
              <span class="badge text-xs" style="background-color: ${getMarkerColor(issue.status)}20; color: ${getMarkerColor(issue.status)}">
                ${issue.status.replace('_', ' ')}
              </span>
            </div>
            <a href="/issues/${issue.id}" class="btn btn-primary btn-sm w-full text-center block">
              View Details
            </a>
          </div>
        `;
        marker.bindPopup(popupContent);
      }
    });

    const issuesWithCoords = issues.filter((i) => i.latitude && i.longitude);
    if (issuesWithCoords.length > 0) {
      const bounds = L.latLngBounds(
        issuesWithCoords.map((i) => [i.latitude!, i.longitude!] as [number, number])
      );
      if (userLocation) bounds.extend([userLocation.lat, userLocation.lng]);
      mapRef.current.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
    } else if (userLocation) {
      mapRef.current.setView([userLocation.lat, userLocation.lng], 14);
    }
  }, [issues, userLocation, getMarkerColor]);

  return <div ref={containerRef} style={{ height: '100%', width: '100%' }} />;
}

export default function MapPage() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [allIssues, setAllIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [smartSearching, setSmartSearching] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [nearMeOnly, setNearMeOnly] = useState(false);
  const [radiusKm, setRadiusKm] = useState(5);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>(DEFAULT_CENTER);

  useEffect(() => {
    getUserLocation()
      .then((loc) => {
        setUserLocation(loc);
        setMapCenter([loc.lat, loc.lng]);
      })
      .catch(() => {});
  }, []);

  const applyFilters = useCallback(
    (data: Issue[]) => {
      let filtered = data.filter((i) => i.latitude && i.longitude);
      if (nearMeOnly && userLocation) {
        filtered = filterByRadius(filtered, userLocation.lat, userLocation.lng, radiusKm);
      }
      return filtered;
    },
    [nearMeOnly, userLocation, radiusKm]
  );

  const fetchIssues = async () => {
    setLoading(true);
    try {
      const data = await issuesApi.getAll({
        category: selectedCategory || undefined,
        status: selectedStatus || undefined,
        limit: 200,
      });
      let results = data || [];
      setAllIssues(results);

      if (searchQuery.length >= 3) {
        setSmartSearching(true);
        try {
          const matchedIds = await smartSearch(
            searchQuery,
            results.map((i) => ({
              id: i.id,
              title: i.title,
              description: i.description,
              category: i.category,
              status: i.status,
            }))
          );
          if (matchedIds.length > 0) {
            results = results.filter((i) => matchedIds.includes(i.id));
          } else {
            results = results.filter(
              (i) =>
                i.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (i.description && i.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
                (i.address && i.address.toLowerCase().includes(searchQuery.toLowerCase()))
            );
          }
        } finally {
          setSmartSearching(false);
        }
      } else if (searchQuery) {
        results = results.filter(
          (i) =>
            i.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (i.address && i.address.toLowerCase().includes(searchQuery.toLowerCase()))
        );
      }

      setIssues(applyFilters(results));
    } catch (error) {
      console.error('Error fetching issues:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIssues();
  }, [selectedCategory, selectedStatus, nearMeOnly, radiusKm, userLocation]);

  useEffect(() => {
    if (allIssues.length > 0) {
      setIssues(applyFilters(allIssues));
    }
  }, [nearMeOnly, radiusKm, userLocation, allIssues, applyFilters]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchIssues();
  };

  const centerOnMe = async () => {
    try {
      const loc = await getUserLocation();
      setUserLocation(loc);
      setMapCenter([loc.lat, loc.lng]);
    } catch {
      alert('Could not get your location');
    }
  };

  const getMarkerColor = (status: string) => {
    const colors: Record<string, string> = {
      reported: '#71717a',
      verified: '#3b82f6',
      assigned: '#a855f7',
      in_progress: '#f97316',
      resolved: '#22c55e',
      closed: '#52525b',
    };
    return colors[status] || '#71717a';
  };

  return (
    <div className="h-[calc(100vh-64px)] relative">
      <div className="absolute top-4 left-4 right-4 z-[1000] sm:right-auto sm:w-80">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-neutral-800 rounded-xl shadow-lg p-4 space-y-3"
        >
          <form onSubmit={handleSearch} className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="AI search issues (3+ chars)..."
              className="input pl-10 text-sm"
            />
          </form>

          <div className="flex gap-2">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="select text-sm flex-1"
            >
              <option value="">All Categories</option>
              {ISSUE_CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>{cat.label}</option>
              ))}
            </select>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="select text-sm flex-1"
            >
              <option value="">All Statuses</option>
              {ISSUE_STATUSES.map((status) => (
                <option key={status.value} value={status.value}>{status.label}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={nearMeOnly}
                onChange={(e) => setNearMeOnly(e.target.checked)}
                className="rounded border-neutral-300 text-primary-600"
              />
              Near me only
            </label>
            {nearMeOnly && (
              <select
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                className="select text-xs py-1 w-24"
              >
                <option value={1}>1 km</option>
                <option value={3}>3 km</option>
                <option value={5}>5 km</option>
                <option value={10}>10 km</option>
              </select>
            )}
          </div>

          <button onClick={centerOnMe} className="btn btn-secondary btn-sm w-full">
            <Navigation className="w-4 h-4 mr-2" />
            Center on my location
          </button>

          <div className="text-sm text-neutral-600 dark:text-neutral-400 flex items-center gap-2">
            {smartSearching && <Brain className="w-4 h-4 text-purple-500 animate-pulse" />}
            Showing {issues.length} issues on map
          </div>
        </motion.div>
      </div>

      <div className="absolute bottom-4 left-4 z-[1000]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-neutral-800 rounded-xl shadow-lg p-4"
        >
          <p className="text-sm font-medium text-neutral-900 dark:text-white mb-2">Legend</p>
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs">
              <div className="w-3 h-3 rounded-full bg-blue-500" />
              <span>Your location</span>
            </div>
            {['reported', 'verified', 'in_progress', 'resolved'].map((status) => (
              <div key={status} className="flex items-center gap-2 text-xs">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: getMarkerColor(status) }}
                />
                <span className="text-neutral-600 dark:text-neutral-400 capitalize">
                  {status.replace('_', ' ')}
                </span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {loading ? (
        <div className="h-full flex items-center justify-center bg-neutral-100 dark:bg-neutral-900">
          <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
        </div>
      ) : (
        <MapComponent
          issues={issues}
          userLocation={userLocation}
          mapCenter={mapCenter}
          getMarkerColor={getMarkerColor}
        />
      )}
    </div>
  );
}
