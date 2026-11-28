
import { useEffect, useState } from "react";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";

import { Link } from "react-router-dom";

import {
  MapPinned,
  Search,
  Save,
} from "lucide-react";

import {
  DashboardLayout,
} from "../../components/layout/DashboardLayout";

import {
  DashboardPanel,
} from "../../components/dashboard/DashboardPanel";

import {
  Button,
} from "../../components/ui/Button";

import {
  getEditableJourneys,
  getEditableLoads,
  saveJourneyLocations,
  saveLoadLocations,
  searchPlaces,
} from "../../services/locationApi";

import type {
  SelectedPlace,
} from "../../types/location";

type Role = "shipper" | "carrier";

type Listing = {
  id: string;
  fromName: string;
  toName: string;

  fromLat: string | number | null;
  fromLng: string | number | null;

  toLat: string | number | null;
  toLng: string | number | null;

  status: string;
};

function existingPlace(
  name: string,
  lat: string | number | null,
  lng: string | number | null
): SelectedPlace | null {
  if (lat === null || lng === null) {
    return null;
  }

  const latitude = Number(lat);
  const longitude = Number(lng);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    return null;
  }

  return {
    label: name,
    lat: latitude,
    lng: longitude,
  };
}

function MapPosition({
  place,
}: {
  place: SelectedPlace;
}) {
  const map = useMap();

  useEffect(() => {
    map.setView(
      [place.lat, place.lng],
      13
    );
  }, [map, place.lat, place.lng]);

  return null;
}

function MapClickSelector({
  onPick,
}: {
  onPick: (
    latitude: number,
    longitude: number
  ) => void;
}) {
  useMapEvents({
    click(event) {
      onPick(
        event.latlng.lat,
        event.latlng.lng
      );
    },
  });

  return null;
}

type PlaceSelectorProps = {
  title: string;
  value: SelectedPlace | null;
  onChange: (
    place: SelectedPlace | null
  ) => void;
};

function PlaceSelector({
  title,
  value,
  onChange,
}: PlaceSelectorProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] =
    useState<SelectedPlace[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mapOpen, setMapOpen] = useState(false);

  async function runSearch() {
    const text = query.trim();

    if (text.length < 3) {
      setError("Enter at least three characters");
      return;
    }

    setLoading(true);
    setError("");
    setResults([]);

    try {
      const places = await searchPlaces(text);
      setResults(places);

      if (places.length === 0) {
        setError(
          "No matching places found. Try a more specific area name."
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Location search failed"
      );
    } finally {
      setLoading(false);
    }
  }

  function selectResult(place: SelectedPlace) {
    onChange(place);
    setResults([]);
    setMapOpen(true);
    setError("");
  }

  return (
    <section className="rounded-xl border border-line bg-white p-4">
      <h3 className="text-sm font-semibold text-ink">
        {title}
      </h3>

      <p className="mt-2 text-xs leading-5 text-muted">
        Search an area, street or industrial locality.
        Select the correct result and confirm its
        location on the map.
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <input
          aria-label={`${title} search`}
          value={query}
          onChange={(event) =>
            setQuery(event.target.value)
          }
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void runSearch();
            }
          }}
          placeholder="e.g. Chakan MIDC, Pune"
          className="min-w-44 flex-1 rounded-lg border border-line bg-white px-3 py-2 text-sm"
        />

        <Button
          type="button"
          variant="outline"
          disabled={loading}
          onClick={() => void runSearch()}
        >
          <Search size={15} />
          {loading ? "Searching..." : "Search"}
        </Button>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-3 text-xs text-red-700"
        >
          {error}
        </p>
      )}

      {results.length > 0 && (
        <ul className="mt-3 max-h-52 space-y-1 overflow-y-auto rounded-lg border border-line p-2">
          {results.map((place, index) => (
            <li
              key={`${place.lat}:${place.lng}:${index}`}
            >
              <button
                type="button"
                className="w-full rounded-md px-3 py-2 text-left text-sm hover:bg-canvas"
                onClick={() =>
                  selectResult(place)
                }
              >
                {place.label}
              </button>
            </li>
          ))}
        </ul>
      )}

      {value && (
        <div className="mt-3 rounded-lg bg-canvas p-3">
          <p className="text-xs text-ink">
            <strong>Selected:</strong>{" "}
            {value.label}
          </p>

          <p className="mt-1 font-mono text-xs text-muted">
            {value.lat.toFixed(6)},{" "}
            {value.lng.toFixed(6)}
          </p>

        </div>
      )}

      <button
        type="button"
        className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-brand"
        onClick={() =>
          setMapOpen((open) => !open)
        }
      >
        <MapPinned size={16} />
        {mapOpen
          ? "Hide map"
          : value
            ? "Inspect / adjust on map"
            : "Choose location manually on map"}
      </button>

      {mapOpen && (
        <div className="mt-3">
          <div className="h-80 overflow-hidden rounded-lg border border-line">
            <MapContainer
              center={
                value
                  ? [value.lat, value.lng]
                  : [22.5, 79.0]
              }
              zoom={value ? 13 : 5}
              scrollWheelZoom
              className="h-full w-full"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              {value && (
                <MapPosition place={value} />
              )}

              <MapClickSelector
                onPick={(lat, lng) => {
                  const label = value
                    ? value.label
                    : `${title} — map-selected point`;

                  onChange({
                    label,
                    lat,
                    lng,
                  });
                }}
              />

              {value && (
                <Marker
                  position={[
                    value.lat,
                    value.lng,
                  ]}
                />
              )}
            </MapContainer>
          </div>

          <p className="mt-2 text-xs leading-5 text-muted">
            Zoom into any Indian state, district, city
            or industrial area, then click the desired
            location. The selected latitude and longitude
            will be saved when you confirm the listing.
          </p>
        </div>
      )}

    </section>
  );
}

export function LocationPrecisionPage({
  role,
}: {
  role: Role;
}) {
  const shipper = role === "shipper";

  const [records, setRecords] =
    useState<Listing[]>([]);

  const [selectedId, setSelectedId] =
    useState("");

  const [from, setFrom] =
    useState<SelectedPlace | null>(null);

  const [to, setTo] =
    useState<SelectedPlace | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadRecords() {
    setLoading(true);
    setError("");

    try {
      let listings: Listing[];

      if (shipper) {
        const loads = await getEditableLoads();

        listings = loads.map((load) => ({
          id: load.id,
          fromName: load.pickupName,
          toName: load.deliveryName,
          fromLat: load.pickupLat,
          fromLng: load.pickupLng,
          toLat: load.deliveryLat,
          toLng: load.deliveryLng,
          status: load.status,
        }));
      } else {
        const journeys =
          await getEditableJourneys();

        listings = journeys.map((leg) => ({
          id: leg.id,
          fromName: leg.originName,
          toName: leg.destinationName,
          fromLat: leg.originLat,
          fromLng: leg.originLng,
          toLat: leg.destinationLat,
          toLng: leg.destinationLng,
          status: leg.status,
        }));
      }

      setRecords(listings);
    } catch (err) {
      setRecords([]);

      setError(
        err instanceof Error
          ? err.message
          : "Could not load listings"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadRecords();
  }, [role]);

  function selectListing(id: string) {
    const listing = records.find(
      (item) => item.id === id
    );

    setSelectedId(id);
    setError("");
    setNotice("");

    setFrom(
      listing
        ? existingPlace(
          listing.fromName,
          listing.fromLat,
          listing.fromLng
        )
        : null
    );

    setTo(
      listing
        ? existingPlace(
          listing.toName,
          listing.toLat,
          listing.toLng
        )
        : null
    );
  }

  async function save() {
    if (
      !selectedId ||
      !from ||
      !to
    ) {
      setError(
        "Select both locations before saving"
      );
      return;
    }

    if (
      Math.abs(from.lat - to.lat) < 0.00001 &&
      Math.abs(from.lng - to.lng) < 0.00001
    ) {
      setError(
        "Start and destination must be different points"
      );
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      if (shipper) {
        await saveLoadLocations(
          selectedId,
          from,
          to
        );
      } else {
        await saveJourneyLocations(
          selectedId,
          from,
          to
        );
      }

      setNotice(
        "Precise locations saved successfully."
      );

      await loadRecords();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not save locations"
      );
    } finally {
      setSaving(false);
    }
  }

  const selected = records.find(
    (item) => item.id === selectedId
  );

  const listingPage = shipper
    ? "/app/shipper/loads"
    : "/app/carrier/empty-legs";

  return (
    <DashboardLayout
      role={role}
      title="PRECISE LOCATIONS."
      description={
        shipper
          ? "Select exact pickup and delivery locations for your shipments."
          : "Select exact origin and destination locations for your truck journeys."
      }
    >
      <div className="space-y-5">
        <DashboardPanel
          title="Choose a Listing"
          subtitle="Create your load or journey first, then select its exact locations"
        >
          {loading ? (
            <p className="text-sm text-muted">
              Loading listings...
            </p>
          ) : (
            <>
              <select
                aria-label="Choose listing"
                value={selectedId}
                onChange={(event) =>
                  selectListing(
                    event.target.value
                  )
                }
                className="w-full rounded-lg border border-line bg-white px-3 py-3 text-sm"
              >
                <option value="">
                  Choose a load or journey
                </option>

                {records.map((record) => (
                  <option
                    key={record.id}
                    value={record.id}
                  >
                    {record.fromName} →{" "}
                    {record.toName} (
                    {record.status})
                  </option>
                ))}
              </select>

              {records.length === 0 && (
                <p className="mt-3 text-sm text-muted">
                  No listings found.{" "}
                  <Link
                    to={listingPage}
                    className="font-semibold text-brand"
                  >
                    Create one first.
                  </Link>
                </p>
              )}
            </>
          )}
        </DashboardPanel>

        {selected && (
          <>
            <div className="grid gap-4 lg:grid-cols-2">
              <PlaceSelector
                key={`from-${selectedId}`}
                title={
                  shipper
                    ? "Pickup address / area"
                    : "Journey origin / area"
                }
                value={from}
                onChange={setFrom}
              />

              <PlaceSelector
                key={`to-${selectedId}`}
                title={
                  shipper
                    ? "Delivery address / area"
                    : "Journey destination / area"
                }
                value={to}
                onChange={setTo}
              />
            </div>

            <DashboardPanel
              title="Confirm and Save"
              subtitle="Both address labels and coordinate pairs will be saved"
            >
              <p className="text-sm leading-6 text-muted">
                Inspect both pins before saving.
                A geocoded locality centre is not
                necessarily a loading gate or an
                HGV-accessible entrance.
              </p>

              {error && (
                <p
                  role="alert"
                  className="mt-3 text-sm text-red-700"
                >
                  {error}
                </p>
              )}

              {notice && (
                <p
                  role="status"
                  className="mt-3 text-sm text-emerald-700"
                >
                  {notice}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-4">
                <Button
                  type="button"
                  disabled={
                    saving ||
                    !from ||
                    !to
                  }
                  onClick={() => void save()}
                >
                  <Save size={17} />
                  {saving
                    ? "Saving..."
                    : "Save Precise Locations"}
                </Button>

                <Link
                  to={
                    shipper
                      ? "/app/shipper/matches"
                      : "/app/carrier/empty-legs"
                  }
                  className="text-sm font-semibold text-brand"
                >
                  {shipper
                    ? "Find matching trucks →"
                    : "Return to journeys →"}
                </Link>
              </div>
            </DashboardPanel>
          </>
        )}

        {!selected && error && (
          <p
            role="alert"
            className="text-sm text-red-700"
          >
            {error}
          </p>
        )}

        <p className="flex items-start gap-2 text-xs leading-5 text-muted">
          <MapPinned
            size={15}
            className="mt-0.5 shrink-0"
          />

          Older city-only records remain available.
          Set confirmed coordinates on both the
          shipment and truck journey before relying
          on precise road-route calculations.
        </p>
      </div>
    </DashboardLayout>
  );
}
