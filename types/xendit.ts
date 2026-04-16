export type XenditInvoiceStatus =
  | "PENDING"
  | "PAID"
  | "SETTLED"
  | "EXPIRED"
  | "FAILED"
  | "VOIDED";

export interface XenditCreateInvoiceRequest {
  external_id: string;
  amount: number;
  payer_email?: string;
  description?: string;
  invoice_duration?: number;
  success_redirect_url?: string;
  failure_redirect_url?: string;
  currency?: string;
  reminder_time_unit?: "hours" | "days";
  reminder_time?: number;
  customer?: {
    given_names?: string;
    email?: string;
    mobile_number?: string;
  };
  customer_notification_preference?: {
    invoice_created?: string[];
    invoice_reminder?: string[];
    invoice_paid?: string[];
    invoice_expired?: string[];
  };
  metadata?: Record<string, unknown>;
}

export interface XenditCreateInvoiceResponse {
  id: string;
  external_id: string;
  user_id?: string;
  status: XenditInvoiceStatus;
  merchant_name?: string;
  amount: number;
  payer_email?: string;
  description?: string;
  invoice_url: string;
  expiry_date?: string;
  available_banks?: Array<Record<string, unknown>>;
  available_ewallets?: Array<Record<string, unknown>>;
  available_retail_outlets?: Array<Record<string, unknown>>;
  should_exclude_credit_card?: boolean;
  should_send_email?: boolean;
  created?: string;
  updated?: string;
  currency?: string;
  metadata?: Record<string, unknown>;
}

export interface XenditInvoiceWebhookPayload {
  id: string;
  external_id?: string;
  user_id?: string;
  status: XenditInvoiceStatus;
  merchant_name?: string;
  amount?: number;
  paid_amount?: number;
  paid_at?: string;
  payer_email?: string;
  description?: string;
  invoice_url?: string;
  currency?: string;
  payment_method?: string;
  payment_channel?: string;
  payment_destination?: string;
  payment_id?: string;
  payment_method_id?: string;
  metadata?: Record<string, unknown>;
}