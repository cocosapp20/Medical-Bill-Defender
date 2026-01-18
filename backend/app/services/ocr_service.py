"""
OCR Service - Multi-Provider Document Text Extraction

Supports multiple OCR backends:
1. AWS Textract (recommended for medical bills)
2. Google Cloud Vision (legacy support)
3. Tesseract (local fallback)

AWS Textract is optimized for structured documents like medical bills,
with better table and form field extraction.
"""

import io
import os
import logging
from dataclasses import dataclass, field
from pathlib import Path
from typing import Optional, Dict, Any, List
from enum import Enum

from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


class OCRProvider(Enum):
    """Available OCR providers."""
    AWS_TEXTRACT = "aws_textract"
    GOOGLE_VISION = "google_vision"
    TESSERACT = "tesseract"


@dataclass
class OCRLine:
    """A single line of extracted text."""
    text: str
    confidence: float
    bounding_box: Optional[Dict[str, float]] = None
    line_number: int = 0


@dataclass
class OCRTable:
    """An extracted table from the document."""
    rows: List[List[str]]
    confidence: float
    page_number: int = 1


@dataclass
class OCRKeyValue:
    """An extracted key-value pair (form field)."""
    key: str
    value: str
    confidence: float
    page_number: int = 1


@dataclass
class OCRResult:
    """Complete OCR extraction result."""
    full_text: str
    lines: List[OCRLine]
    tables: List[OCRTable]
    key_values: List[OCRKeyValue]
    confidence: float
    page_count: int
    provider: str
    metadata: Dict[str, Any] = field(default_factory=dict)


class OCRService:
    """
    Unified OCR service with multiple provider support.

    Automatically selects the best available provider:
    1. AWS Textract (if AWS credentials configured)
    2. Google Cloud Vision (if Google credentials configured)
    3. Tesseract (local fallback)
    """

    def __init__(self, provider: Optional[OCRProvider] = None):
        """
        Initialize OCR service.

        Args:
            provider: Force a specific provider (auto-detect if None)
        """
        self.provider = provider or self._detect_provider()
        logger.info(f"OCR service initialized with provider: {self.provider.value}")

    def _detect_provider(self) -> OCRProvider:
        """Auto-detect the best available OCR provider."""
        # Check AWS credentials
        if settings.aws_access_key_id and settings.aws_secret_access_key:
            return OCRProvider.AWS_TEXTRACT

        # Check Google credentials
        if settings.google_cloud_credentials_path or os.environ.get("GOOGLE_APPLICATION_CREDENTIALS"):
            return OCRProvider.GOOGLE_VISION

        # Fallback to Tesseract
        return OCRProvider.TESSERACT

    def process_document(
        self,
        file_path: str,
        extract_tables: bool = True,
        extract_forms: bool = True,
    ) -> Dict[str, Any]:
        """
        Process a document and extract text.

        Args:
            file_path: Path to the file (local path or S3 URL)
            extract_tables: Extract tables (AWS Textract only)
            extract_forms: Extract form fields (AWS Textract only)

        Returns:
            dict with extraction results
        """
        if self.provider == OCRProvider.AWS_TEXTRACT:
            return self._process_with_textract(file_path, extract_tables, extract_forms)
        elif self.provider == OCRProvider.GOOGLE_VISION:
            return self._process_with_vision(file_path)
        else:
            return self._process_with_tesseract(file_path)

    def _process_with_textract(
        self,
        file_path: str,
        extract_tables: bool = True,
        extract_forms: bool = True,
    ) -> Dict[str, Any]:
        """Process document using AWS Textract."""
        try:
            import boto3
        except ImportError:
            logger.error("boto3 not installed - falling back to Tesseract")
            return self._process_with_tesseract(file_path)

        try:
            # Create Textract client
            client = boto3.client(
                "textract",
                aws_access_key_id=settings.aws_access_key_id,
                aws_secret_access_key=settings.aws_secret_access_key,
                region_name=settings.aws_region,
            )

            # Read document
            if file_path.startswith("s3://"):
                # Process from S3
                parts = file_path.replace("s3://", "").split("/", 1)
                bucket = parts[0]
                key = parts[1]

                # Determine feature types
                feature_types = ["TABLES"] if extract_tables else []
                if extract_forms:
                    feature_types.append("FORMS")

                if feature_types:
                    response = client.analyze_document(
                        Document={"S3Object": {"Bucket": bucket, "Name": key}},
                        FeatureTypes=feature_types,
                    )
                else:
                    response = client.detect_document_text(
                        Document={"S3Object": {"Bucket": bucket, "Name": key}},
                    )
            else:
                # Process from local file
                with open(file_path, "rb") as f:
                    document_bytes = f.read()

                feature_types = ["TABLES"] if extract_tables else []
                if extract_forms:
                    feature_types.append("FORMS")

                if feature_types:
                    response = client.analyze_document(
                        Document={"Bytes": document_bytes},
                        FeatureTypes=feature_types,
                    )
                else:
                    response = client.detect_document_text(
                        Document={"Bytes": document_bytes},
                    )

            # Parse response
            return self._parse_textract_response(response)

        except Exception as e:
            logger.error(f"Textract processing failed: {e}")
            # Fallback to Tesseract
            return self._process_with_tesseract(file_path)

    def _parse_textract_response(self, response: Dict[str, Any]) -> Dict[str, Any]:
        """Parse AWS Textract response into our format."""
        blocks = response.get("Blocks", [])

        lines = []
        tables = []
        key_values = []
        full_text_parts = []
        confidences = []

        # Index blocks by ID for relationship lookup
        block_map = {block["Id"]: block for block in blocks}

        for block in blocks:
            block_type = block.get("BlockType")
            confidence = block.get("Confidence", 0) / 100  # Convert to 0-1

            if block_type == "LINE":
                text = block.get("Text", "")
                lines.append(OCRLine(
                    text=text,
                    confidence=confidence,
                    bounding_box=block.get("Geometry", {}).get("BoundingBox"),
                    line_number=len(lines) + 1,
                ))
                full_text_parts.append(text)
                confidences.append(confidence)

            elif block_type == "TABLE":
                table = self._extract_table(block, block_map)
                if table:
                    tables.append(table)

            elif block_type == "KEY_VALUE_SET":
                if block.get("EntityTypes", []) == ["KEY"]:
                    kv = self._extract_key_value(block, block_map)
                    if kv:
                        key_values.append(kv)

        avg_confidence = sum(confidences) / len(confidences) if confidences else 0

        return {
            "full_text": "\n".join(full_text_parts),
            "lines": [{"text": l.text, "confidence": l.confidence} for l in lines],
            "tables": [{"rows": t.rows, "confidence": t.confidence} for t in tables],
            "key_values": [{"key": kv.key, "value": kv.value} for kv in key_values],
            "confidence": avg_confidence,
            "page_count": response.get("DocumentMetadata", {}).get("Pages", 1),
            "provider": "aws_textract",
            "metadata": {
                "block_count": len(blocks),
            },
        }

    def _extract_table(self, table_block: Dict, block_map: Dict) -> Optional[OCRTable]:
        """Extract table data from Textract table block."""
        try:
            rows = {}
            for relationship in table_block.get("Relationships", []):
                if relationship["Type"] == "CHILD":
                    for cell_id in relationship["Ids"]:
                        cell = block_map.get(cell_id)
                        if cell and cell["BlockType"] == "CELL":
                            row_idx = cell.get("RowIndex", 0)
                            col_idx = cell.get("ColumnIndex", 0)

                            # Get cell text
                            cell_text = self._get_block_text(cell, block_map)

                            if row_idx not in rows:
                                rows[row_idx] = {}
                            rows[row_idx][col_idx] = cell_text

            # Convert to list of lists
            if rows:
                max_row = max(rows.keys())
                max_col = max(max(cols.keys()) for cols in rows.values())

                table_data = []
                for r in range(1, max_row + 1):
                    row_data = []
                    for c in range(1, max_col + 1):
                        row_data.append(rows.get(r, {}).get(c, ""))
                    table_data.append(row_data)

                return OCRTable(
                    rows=table_data,
                    confidence=table_block.get("Confidence", 0) / 100,
                )

        except Exception as e:
            logger.error(f"Table extraction failed: {e}")

        return None

    def _extract_key_value(self, key_block: Dict, block_map: Dict) -> Optional[OCRKeyValue]:
        """Extract key-value pair from Textract KEY_VALUE_SET block."""
        try:
            key_text = self._get_block_text(key_block, block_map)

            # Find the value block
            value_text = ""
            for relationship in key_block.get("Relationships", []):
                if relationship["Type"] == "VALUE":
                    for value_id in relationship["Ids"]:
                        value_block = block_map.get(value_id)
                        if value_block:
                            value_text = self._get_block_text(value_block, block_map)

            if key_text:
                return OCRKeyValue(
                    key=key_text,
                    value=value_text,
                    confidence=key_block.get("Confidence", 0) / 100,
                )

        except Exception as e:
            logger.error(f"Key-value extraction failed: {e}")

        return None

    def _get_block_text(self, block: Dict, block_map: Dict) -> str:
        """Get text content from a block, following child relationships."""
        text_parts = []

        for relationship in block.get("Relationships", []):
            if relationship["Type"] == "CHILD":
                for child_id in relationship["Ids"]:
                    child = block_map.get(child_id)
                    if child and child["BlockType"] in ["WORD", "SELECTION_ELEMENT"]:
                        if child["BlockType"] == "WORD":
                            text_parts.append(child.get("Text", ""))
                        elif child["BlockType"] == "SELECTION_ELEMENT":
                            text_parts.append("[X]" if child.get("SelectionStatus") == "SELECTED" else "[ ]")

        return " ".join(text_parts)

    def _process_with_vision(self, file_path: str) -> Dict[str, Any]:
        """Process document using Google Cloud Vision."""
        try:
            from google.cloud import vision
            from google.oauth2 import service_account
        except ImportError:
            logger.error("google-cloud-vision not installed - falling back to Tesseract")
            return self._process_with_tesseract(file_path)

        try:
            # Create Vision client
            creds_path = settings.google_cloud_credentials_path
            if creds_path and os.path.exists(creds_path):
                credentials = service_account.Credentials.from_service_account_file(creds_path)
                client = vision.ImageAnnotatorClient(credentials=credentials)
            else:
                client = vision.ImageAnnotatorClient()

            # Read document
            with open(file_path, "rb") as f:
                content = f.read()

            image = vision.Image(content=content)
            response = client.document_text_detection(image=image)

            if response.error.message:
                raise Exception(f"Vision API error: {response.error.message}")

            full_text = response.full_text_annotation.text if response.full_text_annotation else ""

            # Extract lines
            lines = []
            if response.full_text_annotation:
                for page in response.full_text_annotation.pages:
                    for block in page.blocks:
                        for paragraph in block.paragraphs:
                            for word in paragraph.words:
                                word_text = "".join([s.text for s in word.symbols])
                                lines.append({
                                    "text": word_text,
                                    "confidence": word.confidence if hasattr(word, "confidence") else 0.9,
                                })

            return {
                "full_text": full_text,
                "lines": lines,
                "tables": [],  # Vision doesn't extract tables
                "key_values": [],  # Vision doesn't extract form fields
                "confidence": 0.9,  # Vision doesn't provide overall confidence
                "page_count": 1,
                "provider": "google_vision",
                "metadata": {},
            }

        except Exception as e:
            logger.error(f"Vision processing failed: {e}")
            return self._process_with_tesseract(file_path)

    def _process_with_tesseract(self, file_path: str) -> Dict[str, Any]:
        """Process document using local Tesseract OCR."""
        try:
            import pytesseract
            from PIL import Image
        except ImportError:
            logger.error("pytesseract not installed")
            return {
                "full_text": "[OCR not available - no OCR libraries installed]",
                "lines": [],
                "tables": [],
                "key_values": [],
                "confidence": 0,
                "page_count": 0,
                "provider": "none",
                "metadata": {"error": "No OCR libraries available"},
            }

        try:
            # Handle PDF
            path = Path(file_path)
            if path.suffix.lower() == ".pdf":
                try:
                    from pdf2image import convert_from_path
                    images = convert_from_path(file_path, dpi=300)
                except ImportError:
                    return {
                        "full_text": "[PDF processing not available - pdf2image not installed]",
                        "lines": [],
                        "tables": [],
                        "key_values": [],
                        "confidence": 0,
                        "page_count": 0,
                        "provider": "tesseract",
                        "metadata": {"error": "pdf2image not installed"},
                    }
            else:
                images = [Image.open(file_path)]

            # Process each page
            all_text = []
            all_lines = []

            for i, image in enumerate(images):
                # Run Tesseract
                text = pytesseract.image_to_string(image)
                all_text.append(text)

                # Get detailed data
                data = pytesseract.image_to_data(image, output_type=pytesseract.Output.DICT)

                for j, word in enumerate(data["text"]):
                    if word.strip():
                        conf = data["conf"][j]
                        all_lines.append({
                            "text": word,
                            "confidence": conf / 100 if conf > 0 else 0.5,
                        })

            return {
                "full_text": "\n\n".join(all_text),
                "lines": all_lines,
                "tables": [],
                "key_values": [],
                "confidence": 0.7,  # Tesseract typical confidence
                "page_count": len(images),
                "provider": "tesseract",
                "metadata": {},
            }

        except Exception as e:
            logger.error(f"Tesseract processing failed: {e}")
            return {
                "full_text": f"[OCR failed: {str(e)}]",
                "lines": [],
                "tables": [],
                "key_values": [],
                "confidence": 0,
                "page_count": 0,
                "provider": "tesseract",
                "metadata": {"error": str(e)},
            }

    def is_available(self) -> bool:
        """Check if any OCR provider is available."""
        return self.provider != OCRProvider.TESSERACT or self._check_tesseract()

    def _check_tesseract(self) -> bool:
        """Check if Tesseract is installed."""
        try:
            import pytesseract
            pytesseract.get_tesseract_version()
            return True
        except Exception:
            return False
