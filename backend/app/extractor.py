import re
import io
import fitz
import pytesseract

from PIL import Image
from pathlib import Path

def extract_text(file_path):
    path = Path(file_path)

    if path.suffix.lower() == ".pdf":
        document = fitz.open(path)
        pages = [page.get_text() for page in document]
        text = "\n".join(pages)

        if len(text.strip()) < 30:
            for page in document:
                pix = page.get_pixmap(matrix=fitz.Matrix(2, 2))
                image = Image.open(
                    io.BytesIO(pix.tobytes("png"))
                )
                text += "\n" + pytesseract.image_to_string(
                    image, config="--psm 6"
                )
        return text

    image = Image.open(path)
    return pytesseract.image_to_string(image, config="--psm 6")


def find_value(patterns, text):
    for pattern in patterns:
        match = re.search(pattern, text, re.I | re.M)
        if match:
            return match.group(1).strip()
    return None


def parse_invoice(text):
    number = find_value([
        r"(?:invoice\s*(?:number|no|#)|facture\s*(?:n[°o]|num[eé]ro))\s*[:#\-]?\s*([A-Z0-9\-/]+)"
    ], text)

    date = find_value([
        r"(?:date|invoice date|date de facture)\s*[:\-]?\s*(\d{1,4}[./-]\d{1,2}[./-]\d{1,4})"
    ], text)

    total = find_value([
        r"(?:grand total|total due|amount due|total ttc|total)\s*[:\-]?\s*([0-9][0-9., ]*)"
    ], text)

    tax = find_value([
        r"(?:tax|vat|tva)\s*[:\-]?\s*([0-9][0-9., ]*)"
    ], text)

    supplier = next(
        (line.strip() for line in text.splitlines() if line.strip()),
        None
    )

    def number_value(value):
        if not value:
            return None
        value = value.replace(" ", "").replace(",", ".")
        try:
            return float(value)
        except ValueError:
            return None

    return {
        "supplier": supplier,
        "invoice_number": number,
        "invoice_date": date,
        "currency": None,
        "subtotal": None,
        "tax": number_value(tax),
        "total": number_value(total),
    }