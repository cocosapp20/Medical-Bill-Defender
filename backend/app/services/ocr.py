"""OCR service for extracting text from medical bills."""

import io
import os
from dataclasses import dataclass
from pathlib import Path
from typing import Optional

import structlog
from PIL import Image

from app.config import get_settings

logger = structlog.get_logger()
settings = get_settings()

# Try to import Google Cloud Vision
try:
    from google.cloud import vision
    from google.oauth2 import service_account
    VISION_AVAILABLE = True
except ImportError:
    VISION_AVAILABLE = False
    logger.warning("google-cloud-vision not installed, OCR will use fallback mode")

# Try to import pdf2image
try:
    from pdf2image import convert_from_path
    PDF2IMAGE_AVAILABLE = True
except ImportError:
    PDF2IMAGE_AVAILABLE = False
    logger.warning("pdf2image not installed, PDF processing unavailable")


@dataclass
class OCRResult:
    """Result of OCR text extraction."""

    raw_text: str
    confidence: float
    page_count: int
    metadata: dict


@dataclass
class OCRPage:
    """OCR result for a single page."""

    page_number: int
    text: str
    confidence: float
    width: int
    height: int


class OCRService:
    """Service for extracting text from images and PDFs using Google Cloud Vision."""

    def __init__(self):
        self._client: Optional[object] = None
        self._initialized = False

    def _get_client(self):
        """Get or create the Vision API client."""
        if self._client is not None:
            return self._client

        if not VISION_AVAILABLE:
            logger.warning("Vision API not available")
            return None

        try:
            # Check for credentials file path
            creds_path = settings.google_cloud_credentials_path
            if creds_path and os.path.exists(creds_path):
                credentials = service_account.Credentials.from_service_account_file(creds_path)
                self._client = vision.ImageAnnotatorClient(credentials=credentials)
            elif os.environ.get("GOOGLE_APPLICATION_CREDENTIALS"):
                # Use default credentials from environment
                self._client = vision.ImageAnnotatorClient()
            else:
                logger.warning("No Google Cloud credentials found, OCR will use fallback mode")
                return None

            self._initialized = True
            logger.info("Google Cloud Vision client initialized")
            return self._client

        except Exception as e:
            logger.error("Failed to initialize Vision client", error=str(e))
            return None

    async def extract_text(self, file_path: str) -> OCRResult:
        """
        Extract text from an image or PDF file.

        Args:
            file_path: Path to the file to process

        Returns:
            OCRResult with extracted text and metadata
        """
        path = Path(file_path)
        if not path.exists():
            raise FileNotFoundError(f"File not found: {file_path}")

        file_ext = path.suffix.lower()
        logger.info("Starting OCR extraction", file_path=file_path, file_type=file_ext)

        if file_ext == ".pdf":
            return await self._process_pdf(file_path)
        elif file_ext in [".jpg", ".jpeg", ".png"]:
            return await self._process_image(file_path)
        else:
            raise ValueError(f"Unsupported file type: {file_ext}")

    async def _process_pdf(self, file_path: str) -> OCRResult:
        """Process a PDF file by converting pages to images."""
        if not PDF2IMAGE_AVAILABLE:
            logger.warning("pdf2image not available, returning empty result")
            return OCRResult(
                raw_text="[PDF processing not available - pdf2image not installed]",
                confidence=0.0,
                page_count=0,
                metadata={"error": "pdf2image not installed"},
            )

        try:
            # Convert PDF pages to images
            images = convert_from_path(
                file_path,
                dpi=settings.ocr_dpi,
                first_page=1,
                last_page=settings.ocr_max_pages,
            )

            logger.info("PDF converted to images", page_count=len(images))

            # Process each page
            pages: list[OCRPage] = []
            for i, image in enumerate(images):
                page_result = await self._ocr_image(image, i + 1)
                pages.append(page_result)

            # Combine results
            all_text = "\n\n".join(f"--- Page {p.page_number} ---\n{p.text}" for p in pages)
            avg_confidence = sum(p.confidence for p in pages) / len(pages) if pages else 0

            return OCRResult(
                raw_text=all_text,
                confidence=avg_confidence,
                page_count=len(pages),
                metadata={
                    "pages": [
                        {
                            "page": p.page_number,
                            "confidence": p.confidence,
                            "dimensions": f"{p.width}x{p.height}",
                        }
                        for p in pages
                    ]
                },
            )

        except Exception as e:
            logger.error("PDF processing failed", error=str(e), file_path=file_path)
            raise

    async def _process_image(self, file_path: str) -> OCRResult:
        """Process a single image file."""
        try:
            with Image.open(file_path) as img:
                page_result = await self._ocr_image(img, 1)

            return OCRResult(
                raw_text=page_result.text,
                confidence=page_result.confidence,
                page_count=1,
                metadata={
                    "dimensions": f"{page_result.width}x{page_result.height}",
                },
            )

        except Exception as e:
            logger.error("Image processing failed", error=str(e), file_path=file_path)
            raise

    async def _ocr_image(self, image: Image.Image, page_number: int) -> OCRPage:
        """
        Perform OCR on a single image.

        Args:
            image: PIL Image object
            page_number: Page number for logging

        Returns:
            OCRPage with extracted text
        """
        width, height = image.size
        client = self._get_client()

        if client is None:
            # Fallback mode - return placeholder
            logger.warning("Using OCR fallback mode", page=page_number)
            return OCRPage(
                page_number=page_number,
                text="[OCR not available - Google Cloud Vision credentials not configured]",
                confidence=0.0,
                width=width,
                height=height,
            )

        try:
            # Convert image to bytes
            img_byte_arr = io.BytesIO()
            # Convert to RGB if necessary (for PNG with alpha)
            if image.mode in ("RGBA", "P"):
                image = image.convert("RGB")
            image.save(img_byte_arr, format="JPEG", quality=95)
            content = img_byte_arr.getvalue()

            # Call Vision API
            vision_image = vision.Image(content=content)
            response = client.document_text_detection(image=vision_image)

            if response.error.message:
                raise Exception(f"Vision API error: {response.error.message}")

            # Extract text and confidence
            full_text = response.full_text_annotation.text if response.full_text_annotation else ""

            # Calculate average confidence from pages
            confidence = 0.0
            if response.full_text_annotation and response.full_text_annotation.pages:
                confidences = []
                for page in response.full_text_annotation.pages:
                    for block in page.blocks:
                        if hasattr(block, "confidence"):
                            confidences.append(block.confidence)
                if confidences:
                    confidence = sum(confidences) / len(confidences)

            logger.info(
                "OCR completed",
                page=page_number,
                text_length=len(full_text),
                confidence=confidence,
            )

            return OCRPage(
                page_number=page_number,
                text=full_text,
                confidence=confidence,
                width=width,
                height=height,
            )

        except Exception as e:
            logger.error("Vision API call failed", error=str(e), page=page_number)
            # Return empty result on error
            return OCRPage(
                page_number=page_number,
                text=f"[OCR failed: {str(e)}]",
                confidence=0.0,
                width=width,
                height=height,
            )

    def is_available(self) -> bool:
        """Check if OCR service is available and configured."""
        client = self._get_client()
        return client is not None
