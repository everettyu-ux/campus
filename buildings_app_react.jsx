import React, { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { MapPin, Search, X, ExternalLink } from "lucide-react";

/**
 * Buildings App
 * - Search + filters
 * - Building details panel
 * - Open in Google Maps
 *
 * Replace SAMPLE_BUILDINGS with your real dataset.
 */

const SAMPLE_BUILDINGS = [
  {
    id: "temple-001",
    name: "Charles Library",
    campus: "Main",
    category: "Library",
    address: "1900 N 13th St, Philadelphia, PA 19122",
    code: "CHAR",
    tags: ["study", "printing", "quiet"],
    notes: "Main research library. Great study spaces.",
    lat: 39.9806,
    lng: -75.1577,
  },
  {
    id: "temple-002",
    name: "Liacouras Center",
    campus: "Main",
    category: "Arena",
    address: "1776 N Broad St, Philadelphia, PA 19122",
    code: "LIA",
    tags: ["basketball", "events"],
    notes: "Arena for games and major events.",
    lat: 39.9797,
    lng: -75.1568,
  },
  {
    id: "temple-003",
    name: "Student Center",
    campus: "Main",
    category: "Student Life",
    address: "1755 N 13th St, Philadelphia, PA 19122",
    code: "TSC",
    tags: ["food", "meeting", "lounges"],
    notes: "Dining + lounges + meeting rooms.",
    lat: 39.9801,
    lng: -75.1584,
  },
  {
    id: "temple-004",
    name: "Temple University Hospital",
    campus: "Health Sciences",
    category: "Hospital",
    address: "3401 N Broad St, Philadelphia, PA 19140",
    code: "TUH",
    tags: ["health", "emergency"],
    notes: "Major clinical site.",
    lat: 40.0026,
    lng: -75.1527,
  },
  {
    id: "temple-005",
    name: "Temple Center City",
    campus: "Center City",
    category: "Academic",
    address: "1515 Market St, Philadelphia, PA 19102",
    code: "TUCC",
    tags: ["classes", "evening"],
    notes: "Center City campus location.",
    lat: 39.9526,
    lng: -75.1666,
  },
];

const CAMPUSES = ["All", "Main", "Health Sciences", "Center City", "Ambler", "Harrisburg", "Japan"]; // extend as needed
const CATEGORIES = ["All", "Academic", "Library", "Student Life", "Arena", "Dining", "Hospital", "Residence", "Admin", "Other"];

function toMapsUrl({ name, address, lat, lng }) {
  // Prefer lat/lng when available for more precise pins
  if (typeof lat === "number" && typeof lng === "number") {
    return `https://www.google.com/maps?q=${lat},${lng}`;
  }
  const q = encodeURIComponent(address || name);
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

function scoreMatch(haystack, needle) {
  // Simple fuzzy-ish ranking
  if (!needle) return 0;
  const h = haystack.toLowerCase();
  const n = needle.toLowerCase();
  if (h === n) return 100;
  if (h.startsWith(n)) return 60;
  if (h.includes(n)) return 30;
  return -1;
}

function buildSearchBlob(b) {
  return [
    b.name,
    b.code,
    b.campus,
    b.category,
    b.address,
    ...(b.tags || []),
    b.notes,
  ]
    .filter(Boolean)
    .join(" · ");
}

export default function BuildingsApp() {
  const [query, setQuery] = useState("");
  const [campus, setCampus] = useState("All");
  const [category, setCategory] = useState("All");
  const [view, setView] = useState("list");
  const [selectedId, setSelectedId] = useState(SAMPLE_BUILDINGS[0]?.id ?? null);

  const selected = useMemo(
    () => SAMPLE_BUILDINGS.find((b) => b.id === selectedId) ?? null,
    [selectedId]
  );

  const filtered = useMemo(() => {
    const q = query.trim();

    const base = SAMPLE_BUILDINGS.filter((b) => {
      const campusOk = campus === "All" ? true : b.campus === campus;
      const categoryOk = category === "All" ? true : b.category === category;
      if (!campusOk || !categoryOk) return false;

      if (!q) return true;
      const blob = buildSearchBlob(b);
      return blob.toLowerCase().includes(q.toLowerCase());
    });

    // Rank results by best match on name/code/address
    const ranked = base
      .map((b) => {
        const q = query.trim();
        if (!q) return { b, score: 0 };
        const s1 = scoreMatch(b.name, q);
        const s2 = scoreMatch(b.code || "", q);
        const s3 = scoreMatch(b.address || "", q);
        const s4 = scoreMatch(buildSearchBlob(b), q);
        return { b, score: Math.max(s1, s2, s3, s4) };
      })
      .sort((a, c) => c.score - a.score || a.b.name.localeCompare(c.b.name))
      .map((x) => x.b);

    return ranked;
  }, [query, campus, category]);

  // Keep selection valid when filters change
  React.useEffect(() => {
    if (!filtered.length) {
      setSelectedId(null);
      return;
    }
    if (selectedId && filtered.some((b) => b.id === selectedId)) return;
    setSelectedId(filtered[0].id);
  }, [filtered, selectedId]);

  const mapsUrl = selected ? toMapsUrl(selected) : null;

  return (
    <div className="min-h-screen w-full bg-background">
      <div className="mx-auto max-w-6xl p-4 md:p-8">
        <header className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">
              Buildings
            </h1>
            <p className="text-sm text-muted-foreground">
              Search, filter, and open directions for campus buildings.
            </p>
          </div>

          <Tabs value={view} onValueChange={setView} className="w-full md:w-auto">
            <TabsList className="w-full md:w-auto">
              <TabsTrigger value="list" className="flex-1 md:flex-none">
                List
              </TabsTrigger>
              <TabsTrigger value="map" className="flex-1 md:flex-none">
                Map
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </header>

        <Card className="mb-6 rounded-2xl shadow-sm">
          <CardContent className="p-4 md:p-6">
            <div className="grid gap-3 md:grid-cols-12 md:items-center">
              <div className="md:col-span-6">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search by name, code, address, tag…"
                    className="pl-9 rounded-xl"
                  />
                  {query ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setQuery("")}
                      className="absolute right-1 top-1/2 -translate-y-1/2 rounded-xl"
                      aria-label="Clear search"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  ) : null}
                </div>
              </div>

              <div className="md:col-span-3">
                <Select value={campus} onValueChange={setCampus}>
                  <SelectTrigger className="rounded-xl">
                    <SelectValue placeholder="Campus" />
                  </SelectTrigger>
                  <SelectContent>
                    {CAMPUSES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="md:col-span-3">
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="rounded-xl">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="md:col-span-12 flex flex-wrap gap-2 pt-1">
                <Badge variant="secondary" className="rounded-xl">
                  {filtered.length} result{filtered.length === 1 ? "" : "s"}
                </Badge>
                {campus !== "All" ? (
                  <Badge className="rounded-xl" variant="outline">
                    Campus: {campus}
                  </Badge>
                ) : null}
                {category !== "All" ? (
                  <Badge className="rounded-xl" variant="outline">
                    Category: {category}
                  </Badge>
                ) : null}
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 md:grid-cols-12">
          {/* Results */}
          <Card className="md:col-span-5 rounded-2xl shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Buildings</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="max-h-[560px] overflow-auto">
                {filtered.length ? (
                  <ul className="divide-y">
                    {filtered.map((b) => {
                      const active = b.id === selectedId;
                      return (
                        <li key={b.id}>
                          <button
                            onClick={() => setSelectedId(b.id)}
                            className={`w-full text-left px-4 py-3 transition hover:bg-muted/50 ${
                              active ? "bg-muted/60" : ""
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <div className="font-medium leading-snug">
                                  {b.name}
                                </div>
                                <div className="text-xs text-muted-foreground mt-1">
                                  {b.campus} • {b.category}
                                  {b.code ? ` • ${b.code}` : ""}
                                </div>
                                {b.address ? (
                                  <div className="text-xs text-muted-foreground mt-1 line-clamp-1">
                                    {b.address}
                                  </div>
                                ) : null}
                              </div>
                              <MapPin className="h-4 w-4 text-muted-foreground mt-1" />
                            </div>
                            {b.tags?.length ? (
                              <div className="mt-2 flex flex-wrap gap-1">
                                {b.tags.slice(0, 3).map((t) => (
                                  <Badge
                                    key={t}
                                    variant="secondary"
                                    className="rounded-xl"
                                  >
                                    {t}
                                  </Badge>
                                ))}
                                {b.tags.length > 3 ? (
                                  <Badge variant="outline" className="rounded-xl">
                                    +{b.tags.length - 3}
                                  </Badge>
                                ) : null}
                              </div>
                            ) : null}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="px-4 py-10 text-sm text-muted-foreground">
                    No matches. Try a different search or reset filters.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Details */}
          <Card className="md:col-span-7 rounded-2xl shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Details</CardTitle>
            </CardHeader>
            <CardContent className="p-4 md:p-6">
              {selected ? (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-semibold tracking-tight">
                        {selected.name}
                      </h2>
                      <div className="mt-1 text-sm text-muted-foreground">
                        {selected.campus} • {selected.category}
                        {selected.code ? ` • ${selected.code}` : ""}
                      </div>
                    </div>
                    {mapsUrl ? (
                      <Button
                        asChild
                        className="rounded-xl"
                        variant="secondary"
                      >
                        <a href={mapsUrl} target="_blank" rel="noreferrer">
                          Directions <ExternalLink className="ml-2 h-4 w-4" />
                        </a>
                      </Button>
                    ) : null}
                  </div>

                  {selected.address ? (
                    <div>
                      <div className="text-xs uppercase tracking-wide text-muted-foreground">
                        Address
                      </div>
                      <div className="mt-1 text-sm">{selected.address}</div>
                    </div>
                  ) : null}

                  {selected.tags?.length ? (
                    <div>
                      <div className="text-xs uppercase tracking-wide text-muted-foreground">
                        Tags
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {selected.tags.map((t) => (
                          <Badge key={t} variant="secondary" className="rounded-xl">
                            {t}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {selected.notes ? (
                    <div>
                      <div className="text-xs uppercase tracking-wide text-muted-foreground">
                        Notes
                      </div>
                      <p className="mt-1 text-sm leading-relaxed">
                        {selected.notes}
                      </p>
                    </div>
                  ) : null}

                  <Tabs value={view} onValueChange={setView}>
                    <TabsContent value="list">
                      <div className="rounded-2xl border p-4 text-sm text-muted-foreground">
                        Switch to the <span className="font-medium">Map</span> tab
                        to see the selected building on an embedded map.
                      </div>
                    </TabsContent>
                    <TabsContent value="map">
                      {mapsUrl ? (
                        <div className="rounded-2xl overflow-hidden border">
                          <iframe
                            title="Map"
                            src={(() => {
                              // Use an embeddable URL from the regular maps query.
                              // This works without an API key for basic embedding.
                              // Note: some organizations restrict embedding on certain URLs.
                              const q = selected.lat && selected.lng
                                ? `${selected.lat},${selected.lng}`
                                : selected.address || selected.name;
                              return `https://www.google.com/maps?q=${encodeURIComponent(
                                q
                              )}&output=embed`;
                            })()}
                            className="h-[360px] w-full"
                            loading="lazy"
                          />
                        </div>
                      ) : (
                        <div className="rounded-2xl border p-4 text-sm text-muted-foreground">
                          No map coordinates/address available for embedding.
                        </div>
                      )}

                      <div className="mt-3 flex gap-2">
                        {mapsUrl ? (
                          <Button asChild className="rounded-xl">
                            <a href={mapsUrl} target="_blank" rel="noreferrer">
                              Open in Google Maps
                            </a>
                          </Button>
                        ) : null}
                        <Button
                          className="rounded-xl"
                          variant="outline"
                          onClick={() => {
                            if (!selected) return;
                            const text = `${selected.name}\n${selected.address || ""}`.trim();
                            navigator.clipboard?.writeText(text);
                          }}
                        >
                          Copy info
                        </Button>
                      </div>
                    </TabsContent>
                  </Tabs>
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">
                  Select a building to see details.
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <footer className="mt-8 text-xs text-muted-foreground">
          Tip: Replace <span className="font-mono">SAMPLE_BUILDINGS</span> with
          your real building data (JSON). Include <span className="font-mono">lat</span>
          / <span className="font-mono">lng</span> for best map precision.
        </footer>
      </div>
    </div>
  );
}
