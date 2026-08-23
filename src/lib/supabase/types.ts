export type VerificationStatus = "pending" | "verified" | "rejected";
export type BookingStatus =
  | "draft"
  | "submitted"
  | "quoted"
  | "payment_pending"
  | "paid"
  | "cancelled";
export type PaymentStatus = "created" | "paid" | "failed" | "cancelled";

export type Profile = {
  id: string;
  full_name: string;
  phone: string | null;
  verification_status: VerificationStatus;
  role: "client" | "admin";
  created_at: string;
};

export type Booking = {
  id: string;
  client_id: string;
  event_type: string;
  audience: string;
  event_size: string;
  location: string;
  theme: string | null;
  cooking_menu: string;
  equipment: string | null;
  venue_size: string;
  organizer_email: string;
  organizer_phone: string;
  status: BookingStatus;
  deposit_amount_cents: number;
  created_at: string;
};

export type Payment = {
  id: string;
  booking_id: string;
  paylink_id: string | null;
  external_transaction_id: string;
  amount_cents: number;
  status: PaymentStatus;
  raw_payload: unknown;
  receipt_path: string | null;
  created_at: string;
  updated_at: string;
};

export type GalleryAlbum = {
  id: string;
  title: string;
  story: string;
  price_tag: string | null;
  cover_image_url: string;
  is_published: boolean;
  created_at: string;
};

export type Expense = {
  id: string;
  booking_id: string | null;
  title: string;
  amount_cents: number;
  spent_at: string;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Partial<Profile> & { id: string; full_name: string };
        Update: Partial<Profile>;
        Relationships: [];
      };
      bookings: {
        Row: Booking;
        Insert: Partial<Booking> & {
          client_id: string;
          event_type: string;
          audience: string;
          event_size: string;
          location: string;
          cooking_menu: string;
          venue_size: string;
          organizer_email: string;
          organizer_phone: string;
        };
        Update: Partial<Booking>;
        Relationships: [];
      };
      payments: {
        Row: Payment;
        Insert: Partial<Payment> & {
          booking_id: string;
          external_transaction_id: string;
          amount_cents: number;
        };
        Update: Partial<Payment>;
        Relationships: [];
      };
      gallery_albums: {
        Row: GalleryAlbum;
        Insert: Partial<GalleryAlbum> & { title: string; story: string; cover_image_url: string };
        Update: Partial<GalleryAlbum>;
        Relationships: [];
      };
      expenses: {
        Row: Expense;
        Insert: Partial<Expense> & { title: string; amount_cents: number };
        Update: Partial<Expense>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
  };
};
