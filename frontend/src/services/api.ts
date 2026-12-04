
const API_URL = import.meta.env.PROD
  ? "https://invoiceai-h2k5.onrender.com"
  : "http://127.0.0.1:8000";
  
export interface Invoice {
  id: number;
  filename: string;
  supplier: string | null;
  invoice_number: string | null;
  invoice_date: string | null;
  currency: string | null;
  subtotal: number | null;
  tax: number | null;
  total: number | null;
  raw_text?: string;
  status: string;
  created_at: string;
}

export interface InvoiceUpdate {
  supplier?: string | null;
  invoice_number?: string | null;
  invoice_date?: string | null;
  currency?: string | null;
  subtotal?: number | null;
  tax?: number | null;
  total?: number | null;
}

async function request(url: string, options?: RequestInit) {
  const response = await fetch(`${API_URL}${url}`, options);

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.detail || `Request failed (${response.status})`);
  }

  return response;
}

export async function getInvoices(): Promise<Invoice[]> {
  const response = await request("/api/invoices");
  return response.json();
}

export async function uploadInvoice(file: File) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await request("/api/invoices/upload", {
    method: "POST",
    body: formData,
  });

  return response.json();
}

export async function updateInvoice(id: number, data: InvoiceUpdate): Promise<Invoice> {
  const response = await request(`/api/invoices/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  return response.json();
}

export async function deleteInvoice(id: number) {
  const response = await request(`/api/invoices/${id}`, {
    method: "DELETE",
  });

  return response.json();
}

export function exportInvoices(format: "excel" | "csv") {
  window.open(`${API_URL}/api/invoices/export/${format}`, "_blank");
}
