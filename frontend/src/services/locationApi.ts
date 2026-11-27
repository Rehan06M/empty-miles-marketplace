
import { apiRequest } from "./apiClient";

import type {
  SelectedPlace,
  EditableLoadLocation,
  EditableJourneyLocation,
} from "../types/location";

export function searchPlaces(
  query: string
): Promise<SelectedPlace[]> {
  return apiRequest<SelectedPlace[]>(
    `/locations/search?q=${encodeURIComponent(query)}`
  );
}

export function getEditableLoads():
  Promise<EditableLoadLocation[]> {
  return apiRequest<EditableLoadLocation[]>(
    "/loads"
  );
}

export function getEditableJourneys():
  Promise<EditableJourneyLocation[]> {
  return apiRequest<EditableJourneyLocation[]>(
    "/empty-legs"
  );
}

export function saveLoadLocations(
  id: string,
  pickup: SelectedPlace,
  delivery: SelectedPlace
): Promise<EditableLoadLocation> {
  return apiRequest<EditableLoadLocation>(
    `/loads/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify({
        pickupName: pickup.label,
        pickupLat: pickup.lat,
        pickupLng: pickup.lng,

        deliveryName: delivery.label,
        deliveryLat: delivery.lat,
        deliveryLng: delivery.lng,
      }),
    }
  );
}

export function saveJourneyLocations(
  id: string,
  origin: SelectedPlace,
  destination: SelectedPlace
): Promise<EditableJourneyLocation> {
  return apiRequest<EditableJourneyLocation>(
    `/empty-legs/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify({
        originName: origin.label,
        originLat: origin.lat,
        originLng: origin.lng,

        destinationName: destination.label,
        destinationLat: destination.lat,
        destinationLng: destination.lng,
      }),
    }
  );
}
