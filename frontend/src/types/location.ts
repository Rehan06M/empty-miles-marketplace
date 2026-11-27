
export type SelectedPlace = {
  label: string;
  lat: number;
  lng: number;
};

export type EditableLoadLocation = {
  id: string;
  pickupName: string;
  deliveryName: string;
  pickupLat: string | number | null;
  pickupLng: string | number | null;
  deliveryLat: string | number | null;
  deliveryLng: string | number | null;
  status: string;
};

export type EditableJourneyLocation = {
  id: string;
  originName: string;
  destinationName: string;
  originLat: string | number | null;
  originLng: string | number | null;
  destinationLat: string | number | null;
  destinationLng: string | number | null;
  status: string;
};
