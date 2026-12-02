import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent.parent / "invoices.db"

def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    with get_connection() as conn:
        conn.execute("""
        CREATE TABLE IF NOT EXISTS invoices (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            filename TEXT NOT NULL,
            supplier TEXT,
            invoice_number TEXT,
            invoice_date TEXT,
            currency TEXT,
            subtotal REAL,
            tax REAL,
            total REAL,
            raw_text TEXT,
            status TEXT DEFAULT 'processed',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        """)
        conn.commit()

def save_invoice(data):
    with get_connection() as conn:
        cursor = conn.execute("""
        INSERT INTO invoices
        (filename, supplier, invoice_number, invoice_date,
         currency, subtotal, tax, total, raw_text, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            data["filename"], data["supplier"],
            data["invoice_number"], data["invoice_date"],
            data["currency"], data["subtotal"],
            data["tax"], data["total"], data["raw_text"],
            data["status"]
        ))
        conn.commit()
        return cursor.lastrowid

def list_invoices():
    with get_connection() as conn:
        return [dict(row) for row in conn.execute(
            "SELECT * FROM invoices ORDER BY id DESC"
        ).fetchall()]

def get_invoice(invoice_id):
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM invoices WHERE id = ?", (invoice_id,)
        ).fetchone()
        return dict(row) if row else None

def update_invoice(invoice_id, data):
    allowed = {
        "supplier", "invoice_number", "invoice_date",
        "currency", "subtotal", "tax", "total"
    }
    fields = {k: v for k, v in data.items() if k in allowed}
    if not fields:
        return False

    clause = ", ".join(f"{key} = ?" for key in fields)
    values = list(fields.values()) + [invoice_id]

    with get_connection() as conn:
        cursor = conn.execute(
            f"UPDATE invoices SET {clause} WHERE id = ?", values
        )
        conn.commit()
        return cursor.rowcount > 0

def delete_invoice(invoice_id):
    with get_connection() as conn:
        cursor = conn.execute(
            "DELETE FROM invoices WHERE id = ?", (invoice_id,)
        )
        conn.commit()
        return cursor.rowcount > 0