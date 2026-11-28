
import { useState } from "react";
import {
    MapContainer,
    Marker,
    TileLayer,
    useMapEvents,
} from "react-leaflet";
import { MapPin, Search } from "lucide-react";

import { searchPlaces } from "../../services/locationApi";

import type {
    SelectedPlace,
} from "../../types/location";

type Props = {
    label: string;
    value: SelectedPlace | null;
    onChange: (place: SelectedPlace | null) => void;
};

function PinSelector({
    onPick,
}: {
    onPick: (lat: number, lng: number) => void;
}) {
    useMapEvents({
        click(event) {
            onPick(event.latlng.lat, event.latlng.lng);
        },
    });

    return null;
}

function isInIndiaRegion(
    lat: number,
    lng: number
): boolean {
    // Approximate geographical bounds only.
    // These are not a formal Indian boundary polygon.
    return (
        lat >= 6 &&
        lat <= 38 &&
        lng >= 68 &&
        lng <= 98
    );
}

export function IndiaLocationPicker({
    label,
    value,
    onChange,
}: Props) {
    const [query, setQuery] = useState("");
    const [results, setResults] =
        useState<SelectedPlace[]>([]);

    const [loading, setLoading] = useState(false);
    const [mapOpen, setMapOpen] = useState(false);
    const [error, setError] = useState("");

    // Used for labeling a manually selected point.
    const [manualLabel, setManualLabel] =
        useState("");

    async function search() {
        const text = query.trim();

        if (text.length < 3) {
            setError("Enter at least 3 characters.");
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
                    "No matching place found. Try another search or select a point on the map."
                );
            }
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Location search failed."
            );
        } finally {
            setLoading(false);
        }
    }

    function choosePlace(place: SelectedPlace) {
        onChange(place);
        setQuery(place.label);
        setResults([]);
        setError("");
    }

    function pickPoint(lat: number, lng: number) {
        if (!isInIndiaRegion(lat, lng)) {
            setError(
                "Please select a location within India."
            );
            return;
        }

        const name = manualLabel.trim();

        if (name.length < 3) {
            setError(
                "Enter the city, area or address label before selecting a manual point."
            );
            return;
        }

        onChange({
            label: name,
            lat,
            lng,
        });

        setError("");
    }

    return (
        <div className="space-y-3">
            <label className="block text-sm font-semibold text-ink">
                {label}
            </label>


            <div className="flex w-full items-center gap-2">
                <input
                    type="text"
                    value={query}
                    onChange={(event) =>
                        setQuery(event.target.value)
                    }
                    onKeyDown={(event) => {
                        if (event.key === "Enter") {
                            event.preventDefault();
                            void search();
                        }
                    }}
                    placeholder="Search city, area or address"
                    className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-white px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                />

                <button
                    type="button"
                    onClick={() => void search()}
                    disabled={loading}
                    aria-label={loading ? "Searching locations" : "Search locations"}
                    title="Search locations"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#2F63FF] text-white transition-colors hover:bg-[#2452DC] disabled:opacity-50"
                >
                    <Search size={17} strokeWidth={2} />
                </button>
            </div>


            {results.length > 0 && (
                <ul className="max-h-56 overflow-y-auto rounded-lg border border-line bg-white p-2">
                    {results.map((place, index) => (
                        <li
                            key={`${place.lat}-${place.lng}-${index}`}
                        >
                            <button
                                type="button"
                                onClick={() => choosePlace(place)}
                                className="w-full rounded-md px-3 py-2 text-left text-sm text-ink hover:bg-canvas"
                            >
                                <MapPin
                                    size={14}
                                    className="mr-2 inline text-brand"
                                />
                                {place.label}
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            {value && (
                <div className="rounded-lg border border-line bg-canvas p-3">
                    <p className="text-sm font-semibold text-ink">
                        <MapPin
                            size={15}
                            className="mr-1 inline text-brand"
                        />
                        {value.label}
                    </p>

                    <p className="mt-1 text-xs text-muted">
                        Latitude: {value.lat.toFixed(6)}
                        {" · "}
                        Longitude: {value.lng.toFixed(6)}
                    </p>
                </div>
            )}

            <button
                type="button"
                className="text-xs font-semibold text-brand"
                onClick={() =>
                    setMapOpen((previous) => !previous)
                }
            >
                {mapOpen
                    ? "Hide map"
                    : "Choose or adjust location on map"}
            </button>

            {mapOpen && (
                <div className="space-y-2">
                    <label className="block text-xs font-semibold text-ink">
                        Area / address label for manual selection
                    </label>

                    <input
                        type="text"
                        value={manualLabel}
                        onChange={(event) =>
                            setManualLabel(event.target.value)
                        }
                        maxLength={150}
                        placeholder="e.g. Peenya Industrial Area, Bengaluru"
                        className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm"
                    />

                    <div className="h-72 overflow-hidden rounded-lg border border-line">
                        <MapContainer
                            center={
                                value
                                    ? [value.lat, value.lng]
                                    : [22.5, 79]
                            }
                            zoom={value ? 12 : 5}
                            scrollWheelZoom
                            className="h-full w-full"
                        >
                            <TileLayer
                                attribution='&copy; OpenStreetMap contributors'
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />

                            <PinSelector onPick={pickPoint} />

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

                    <p className="text-xs leading-5 text-muted">
                        Zoom to the required city or industrial
                        area, enter its location label, then
                        click the map to select the point.
                        Verify road and truck access separately.
                    </p>
                </div>
            )}

            {error && (
                <p
                    role="alert"
                    className="text-xs text-red-700"
                >
                    {error}
                </p>
            )}
        </div>
    );
}
