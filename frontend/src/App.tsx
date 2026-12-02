
import { useEffect, useRef, useState } from "react";
import {
  LayoutDashboard,
  FileText,
  Upload,
  Search,
  Download,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertCircle,
  Plus,
  Bell,
  Settings,
  MoreHorizontal,
  Trash2,
  RefreshCw,
  Pencil,
} from "lucide-react";

import "./App.css";

import {
  getInvoices,
  uploadInvoice,
  updateInvoice,
  deleteInvoice,
  exportInvoices,
  type Invoice,
} from "./services/api";

function App() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fileInput = useRef<HTMLInputElement>(null);

  async function loadInvoices() {
    try {
      setError("");
      const data = await getInvoices();
      setInvoices(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load invoices");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadInvoices();
  }, []);

  async function handleUpload(file?: File) {
    if (!file) return;

    const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
    const allowed = [".pdf", ".png", ".jpg", ".jpeg"];

    if (!allowed.includes(extension)) {
      setError("Only PDF, PNG and JPG files are supported.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Maximum file size is 10 MB.");
      return;
    }

    setUploading(true);
    setError("");
    setMessage("");

    try {
      await uploadInvoice(file);
      setMessage("Invoice uploaded and processed successfully.");
      await loadInvoices();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function handleEdit(invoice: Invoice) {
    const supplier = window.prompt(
      "Supplier name:",
      invoice.supplier || ""
    );
    if (supplier === null) return;

    const invoiceNumber = window.prompt(
      "Invoice number:",
      invoice.invoice_number || ""
    );
    if (invoiceNumber === null) return;

    const invoiceDate = window.prompt(
      "Invoice date:",
      invoice.invoice_date || ""
    );
    if (invoiceDate === null) return;

    const totalInput = window.prompt(
      "Total amount:",
      invoice.total?.toString() || ""
    );
    if (totalInput === null) return;

    const total = totalInput.trim() === "" ? null : Number(totalInput);

    if (total !== null && !Number.isFinite(total)) {
      setError("Total must be a valid number.");
      return;
    }

    try {
      setError("");
      await updateInvoice(invoice.id, {
        supplier: supplier.trim() || null,
        invoice_number: invoiceNumber.trim() || null,
        invoice_date: invoiceDate.trim() || null,
        total,
      });

      setMessage("Invoice updated successfully.");
      await loadInvoices();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm("Are you sure you want to delete this invoice?")) {
      return;
    }

    try {
      setError("");
      await deleteInvoice(id);
      setMessage("Invoice deleted successfully.");
      await loadInvoices();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  }

  const filteredInvoices = invoices.filter((invoice) => {
    const searchText = [
      invoice.id,
      invoice.filename,
      invoice.supplier || "",
      invoice.invoice_number || "",
    ].join(" ").toLowerCase();

    const matchesSearch = searchText.includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "all" || invoice.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const totalAmount = invoices.reduce(
    (sum, invoice) => sum + (Number(invoice.total) || 0),
    0
  );

  const processed = invoices.filter(
    (invoice) => invoice.status === "processed"
  ).length;

  const needsReview = invoices.length - processed;

  function money(value: number | null) {
    if (value === null || value === undefined) return "—";

    return value.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  function statusLabel(status: string) {
    return status === "processed" ? "Processed" : "Needs Review";
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">I</div>
          <span>
            Invoice<span className="brand-light">AI</span>
          </span>
        </div>

        <div className="menu-label">WORKSPACE</div>

        <nav>
          <a className="nav-item active" href="#">
            <LayoutDashboard size={19} /> Dashboard
          </a>
          <a className="nav-item" href="#invoices">
            <FileText size={19} /> Invoices
          </a>
          <a className="nav-item" href="#invoices">
            <Clock size={19} /> Processing
          </a>
        </nav>

        <div className="menu-label settings-label">PREFERENCES</div>

        <nav>
          <a className="nav-item" href="#settings">
            <Settings size={19} /> Settings
          </a>
        </nav>

        <div className="sidebar-bottom">
          <div className="user-avatar">AH</div>
          <div className="user-info">
            <strong>Admin User</strong>
            <span>InvoiceAI Workspace</span>
          </div>
          <MoreHorizontal size={20} />
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <span className="breadcrumb">Workspace / </span>
            <strong>Dashboard</strong>
          </div>

          <div className="top-actions">
            <button className="icon-button" title="Notifications">
              <Bell size={19} />
            </button>
            <div className="top-avatar">AH</div>
          </div>
        </header>

        <div className="content">
          <section className="welcome">
            <div>
              <h1>Dashboard</h1>
              <p>Monitor and manage your invoice processing.</p>
            </div>

            <button
              className="primary-button"
              onClick={() => fileInput.current?.click()}
              disabled={uploading}
            >
              <Plus size={18} /> New Invoice
            </button>
          </section>

          <input
            ref={fileInput}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg"
            hidden
            onChange={(event) => handleUpload(event.target.files?.[0])}
          />

          <section className="stats-grid">
            <div className="stat-card">
              <div className="stat-top">
                <span>Total Invoices</span>
                <div className="stat-icon"><FileText size={19} /></div>
              </div>
              <h2>{invoices.length}</h2>
              <span className="stat-change">Stored invoices</span>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>Total Amount</span>
                <div className="stat-icon"><TrendingUp size={19} /></div>
              </div>
              <h2>{money(totalAmount)}</h2>
              <span className="stat-change">Across all invoices</span>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>Processed</span>
                <div className="stat-icon"><CheckCircle size={19} /></div>
              </div>
              <h2>{processed}</h2>
              <span className="stat-change">Successfully extracted</span>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>Needs Review</span>
                <div className="stat-icon"><Clock size={19} /></div>
              </div>
              <h2>{needsReview}</h2>
              <span className="stat-change">Requires attention</span>
            </div>
          </section>

          <section className="upload-banner">
            <div className="upload-icon"><Upload size={25} /></div>

            <div className="upload-text">
              <h3>
                {uploading
                  ? "Processing your invoice..."
                  : "Ready to process your invoices?"}
              </h3>
              <p>
                Upload PDF or image files (maximum 10 MB).
                Data will be extracted automatically.
              </p>
            </div>

            <button
              className="upload-button"
              onClick={() => fileInput.current?.click()}
              disabled={uploading}
            >
              <Upload size={17} />
              {uploading ? "Uploading..." : "Upload Invoice"}
            </button>
          </section>

          {error && (
            <div className="notice error-notice">
              <AlertCircle size={17} /> {error}
            </div>
          )}

          {message && (
            <div className="notice success-notice">
              <CheckCircle size={17} /> {message}
            </div>
          )}

          <section className="table-section" id="invoices">
            <div className="table-heading">
              <div>
                <h2>Recent Invoices</h2>
                <p>Live data from your invoice database.</p>
              </div>

              <div className="export-actions">
                <button
                  className="export-button"
                  onClick={() => exportInvoices("csv")}
                >
                  <Download size={16} /> CSV
                </button>

                <button
                  className="export-button"
                  onClick={() => exportInvoices("excel")}
                >
                  <Download size={16} /> Excel
                </button>

                <button
                  className="export-button"
                  onClick={loadInvoices}
                  title="Refresh"
                >
                  <RefreshCw size={16} />
                </button>
              </div>
            </div>

            <div className="table-tools">
              <div className="search-box">
                <Search size={18} />
                <input
                  placeholder="Search invoices..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>

              <select
                className="filter-button"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
              >
                <option value="all">All Status</option>
                <option value="processed">Processed</option>
                <option value="needs_review">Needs Review</option>
              </select>
            </div>

            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>FILE / SUPPLIER</th>
                    <th>INVOICE NUMBER</th>
                    <th>DATE</th>
                    <th>AMOUNT</th>
                    <th>STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="empty-state">
                        Loading invoices...
                      </td>
                    </tr>
                  ) : filteredInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="empty-state">
                        No invoices found.
                      </td>
                    </tr>
                  ) : (
                    filteredInvoices.map((invoice) => (
                      <tr key={invoice.id}>
                        <td className="invoice-id">#{invoice.id}</td>

                        <td>
                          <strong className="supplier-name">
                            {invoice.supplier || invoice.filename}
                          </strong>
                          <div className="file-name">
                            {invoice.supplier
                              ? invoice.filename
                              : "Supplier not detected"}
                          </div>
                        </td>

                        <td>{invoice.invoice_number || "—"}</td>
                        <td>{invoice.invoice_date || "—"}</td>

                        <td className="amount">
                          {money(invoice.total)} {invoice.currency || ""}
                        </td>

                        <td>
                          <span
                            className={`status ${
                              invoice.status === "processed"
                                ? "processed"
                                : "review"
                            }`}
                          >
                            {invoice.status === "processed"
                              ? <CheckCircle size={14} />
                              : <AlertCircle size={14} />}
                            {statusLabel(invoice.status)}
                          </span>
                        </td>

                        <td>
                          <div className="row-actions">
                            <button
                              className="icon-button edit-button"
                              title="Edit invoice"
                              onClick={() => handleEdit(invoice)}
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              className="icon-button delete-button"
                              title="Delete invoice"
                              onClick={() => handleDelete(invoice.id)}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="table-footer">
              Showing {filteredInvoices.length} of {invoices.length} invoices
            </div>
          </section>

          <footer>© 2026 InvoiceAI. All rights reserved.</footer>
        </div>
      </main>
    </div>
  );
}

export default App;
