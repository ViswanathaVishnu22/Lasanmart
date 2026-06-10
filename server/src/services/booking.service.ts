import { pool } from "../db/pool.js";
import { ApiError } from "../middleware/error.middleware.js";

export type BookingStatus = "pending" | "confirmed" | "in_progress" | "completed" | "cancelled";

export interface BookingRecord {
  id: string;
  businessOwnerId: string;
  providerId: string;
  serviceId: string;
  serviceName: string;
  packageName: string;
  amount: number;
  currency: string;
  status: BookingStatus;
  createdAt: Date;
  updatedAt: Date;
}

interface BookingRow {
  id: string;
  business_owner_id: string;
  provider_id: string;
  service_id: string;
  service_name: string;
  package_name: string;
  amount: string;
  currency: string;
  status: BookingStatus;
  created_at: Date;
  updated_at: Date;
}

const toBooking = (row: BookingRow): BookingRecord => ({
  id: row.id,
  businessOwnerId: row.business_owner_id,
  providerId: row.provider_id,
  serviceId: row.service_id,
  serviceName: row.service_name,
  packageName: row.package_name,
  amount: Number(row.amount),
  currency: row.currency,
  status: row.status,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export interface CreateBookingPayload {
  providerId: string;
  serviceId: string;
  serviceName: string;
  packageName: string;
  amount: number;
  currency?: string;
}

export const createBooking = async (
  businessOwnerId: string,
  payload: CreateBookingPayload,
): Promise<BookingRecord> => {
  const result = await pool.query<BookingRow>(
    `INSERT INTO bookings (
      business_owner_id, provider_id, service_id, service_name, package_name, amount, currency, status
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')
    RETURNING *`,
    [
      businessOwnerId,
      payload.providerId,
      payload.serviceId,
      payload.serviceName,
      payload.packageName,
      payload.amount,
      payload.currency ?? "INR",
    ],
  );
  return toBooking(result.rows[0]);
};

export const listBookingsForBusinessOwner = async (
  businessOwnerId: string,
): Promise<BookingRecord[]> => {
  const result = await pool.query<BookingRow>(
    `SELECT * FROM bookings WHERE business_owner_id = $1 ORDER BY created_at DESC`,
    [businessOwnerId],
  );
  return result.rows.map(toBooking);
};

export const listBookingsForProvider = async (providerId: string): Promise<BookingRecord[]> => {
  const result = await pool.query<BookingRow>(
    `SELECT * FROM bookings WHERE provider_id = $1 ORDER BY created_at DESC`,
    [providerId],
  );
  return result.rows.map(toBooking);
};

export const updateBookingStatus = async (
  bookingId: string,
  status: BookingStatus,
): Promise<BookingRecord> => {
  const result = await pool.query<BookingRow>(
    `UPDATE bookings SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
    [status, bookingId],
  );
  if (result.rowCount === 0) throw new Error("Booking not found");
  return toBooking(result.rows[0]);
};
