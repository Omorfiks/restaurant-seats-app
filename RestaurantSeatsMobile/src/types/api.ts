export const API_URL =
  process.env.API_URL || "http://localhost:3001";

export type OrgListItem = {
  id: string;
  name: string;
  description: string | null;
  address: string | null;
  lat: number;
  lng: number;
  totalCapacity: number;
  occupiedNow: number;
  freeNow: number;
  updatedAt: string;
  telegramUrl: string | null;
  vkUrl: string | null;
  imageUrl: string | null;
  distanceMeters: number;
};

export type LoginResponse = { token: string };

export type RegisterOrgResponse = { token: string; message: string };

export type MeResponse = {
  user: { id: string; email: string; role: "OPERATOR" | "ADMIN" };
  organization: {
    id: string;
    name: string;
    description: string | null;
    address: string | null;
    lat: number;
    lng: number;
    totalCapacity: number;
    occupiedNow: number;
    telegramUrl: string | null;
    vkUrl: string | null;
    updatedAt: string;
    createdAt: string;
  };
};

export type Geo = { lat: number; lng: number };


