export type Role = "admin" | "auditor" | "technician";

export interface User {
  id: number;
  username: string;
  role: Role;
  is_active: boolean;
  date_joined: string;
  last_login: string | null;
}

export interface Pallet {
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: number;
  location: string;
  loaded_at: string;
  loaded_by: string | null;
}

export type LocationStatus = "free" | "occupied" | "transfer";

export interface WarehouseLocation {
  code: string;
  column: string;
  row: number;
  is_transfer_point: boolean;
  status: LocationStatus;
  pallet: Pallet | null;
}

export interface WarehouseMap {
  locations: WarehouseLocation[];
  counts: { total: number; occupied: number; free: number };
}

export interface Movement {
  id: number;
  action: "load" | "unload";
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: number;
  location_code: string;
  performed_by: string | null;
  performed_at: string;
}

export interface DashboardSummary {
  capacity: number;
  occupied: number;
  free: number;
  occupancy_percent: number;
  total_units: number;
  loads_today: number;
  unloads_today: number;
  oldest_pallet: Pallet | null;
  pallets: Pallet[];
  recent_movements: Movement[];
}

export interface HistoryPoint {
  date: string;
  occupied: number | null;
  free: number | null;
  source: "live" | "sample" | "recorded" | "missing";
}

export interface OccupancyHistory {
  days: number;
  definition: string;
  points: HistoryPoint[];
}

export interface Shuttle {
  identifier: string;
  status: string;
  status_label: string;
  battery_percent: number;
  updated_at: string;
}
