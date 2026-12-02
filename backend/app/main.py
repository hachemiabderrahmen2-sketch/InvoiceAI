from pathlib import Path
from uuid import uuid4

import pandas as pd

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from .database import (
    init_db, save_invoice, list_invoices,
    get_invoice, update_invoice, delete_invoice
)
from .extractor import extract_text, parse_invoice
from .schemas import InvoiceUpdate

BASE_DIR = Path(__file__).resolve().parent.parent
UPLOAD_DIR = BASE_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

app = FastAPI(
    title="InvoiceAI API",
    description="AI-powered invoice processing platform",
    version="1.0.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
    ],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup():
    init_db()

@app.get("/")
def home():
    return {"message": "InvoiceAI API is running", "version": "1.0.0"}

@app.get("/api/health")
def health():
    return {"status": "healthy"}

@app.post("/api/invoices/upload")
async def upload_invoice(file: UploadFile = File(...)):
    extension = Path(file.filename or "").suffix.lower()

    if extension not in [".pdf", ".png", ".jpg", ".jpeg"]:
        raise HTTPException(400, "Unsupported file format")

    content = await file.read()

    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(413, "Maximum file size is 10 MB")

    filename = f"{uuid4().hex}{extension}"
    file_path = UPLOAD_DIR / filename

    try:
        file_path.write_bytes(content)
        raw_text = extract_text(file_path)
        extracted = parse_invoice(raw_text)

        data = {
            "filename": file.filename,
            **extracted,
            "raw_text": raw_text,
            "status": "processed" if raw_text.strip() else "needs_review"
        }

        invoice_id = save_invoice(data)

        return {
            "message": "Invoice processed",
            "invoice": get_invoice(invoice_id)
        }

    except Exception as error:
        file_path.unlink(missing_ok=True)
        raise HTTPException(500, f"Processing failed: {str(error)}")

@app.get("/api/invoices")
def invoices():
    return list_invoices()

@app.get("/api/invoices/{invoice_id}")
def invoice_detail(invoice_id: int):
    invoice = get_invoice(invoice_id)
    if not invoice:
        raise HTTPException(404, "Invoice not found")
    return invoice

@app.patch("/api/invoices/{invoice_id}")
def edit_invoice(invoice_id: int, data: InvoiceUpdate):
    if not get_invoice(invoice_id):
        raise HTTPException(404, "Invoice not found")

    update_invoice(
        invoice_id,
        data.model_dump(exclude_unset=True)
    )
    return get_invoice(invoice_id)

@app.delete("/api/invoices/{invoice_id}")
def remove_invoice(invoice_id: int):
    if not delete_invoice(invoice_id):
        raise HTTPException(404, "Invoice not found")
    return {"message": "Invoice deleted"}

@app.get("/api/invoices/export/excel")
def export_excel():
    records = list_invoices()

    if not records:
        raise HTTPException(404, "No invoices to export")

    df = pd.DataFrame(records).drop(columns=["raw_text"], errors="ignore")
    output = BASE_DIR / "invoices_export.xlsx"
    df.to_excel(output, index=False)

    return FileResponse(
        output,
        filename="InvoiceAI_Export.xlsx",
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    )

@app.get("/api/invoices/export/csv")
def export_csv():
    records = list_invoices()

    if not records:
        raise HTTPException(404, "No invoices to export")

    df = pd.DataFrame(records).drop(columns=["raw_text"], errors="ignore")
    output = BASE_DIR / "invoices_export.csv"
    df.to_csv(output, index=False)

    return FileResponse(output, filename="InvoiceAI_Export.csv")