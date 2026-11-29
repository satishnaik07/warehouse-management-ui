import type {
  DashboardSummary, OccupancyHistory, Pallet, Role, Shuttle, User, WarehouseLocation, WarehouseMap,
} from "../types";
import { http, tokens } from "./http";

export const authApi = {
  async login(username: string, password: string): Promise<User> {
    const { data } = await http.post("/api/auth/login/", { username, password });
    tokens.set(data.access, data.refresh);
    return data.user as User;
  },
  async me(): Promise<User> {
    return (await http.get("/api/auth/me/")).data;
  },
};

export const warehouseApi = {
  async map(): Promise<WarehouseMap> {
    return (await http.get("/api/warehouse/map/")).data;
  },
  async location(code: string): Promise<WarehouseLocation> {
    return (await http.get(`/api/warehouse/locations/${code}/`)).data;
  },
  async load(input: { pallet_number: string; barcode: string; product_name: string; quantity: number; location: string }): Promise<Pallet> {
    return (await http.post("/api/warehouse/load/", input)).data;
  },
  async unload(code: string, palletNumber: string) {
    return (await http.post(`/api/warehouse/locations/${code}/unload/`, { pallet_number: palletNumber })).data;
  },
};

export const dashboardApi = {
  async summary(): Promise<DashboardSummary> {
    return (await http.get("/api/dashboard/summary/")).data;
  },
  async history(): Promise<OccupancyHistory> {
    return (await http.get("/api/dashboard/history/")).data;
  },
};

export const shuttleApi = {
  async get(): Promise<Shuttle> {
    return (await http.get("/api/shuttle/")).data;
  },
};

export const usersApi = {
  async list(): Promise<User[]> {
    return (await http.get("/api/users/")).data;
  },
  async create(input: { username: string; password: string; role: Exclude<Role, "admin"> }): Promise<User> {
    return (await http.post("/api/users/", input)).data;
  },
  async update(id: number, changes: { role?: Exclude<Role, "admin">; is_active?: boolean }): Promise<User> {
    return (await http.patch(`/api/users/${id}/`, changes)).data;
  },
  async removeAccess(id: number): Promise<User> {
    return (await http.delete(`/api/users/${id}/`)).data;
  },
  async setPassword(id: number, password: string): Promise<void> {
    await http.post(`/api/users/${id}/password/`, { password });
  },
};
