"""MRF file downloader with retry logic."""

import gzip
import hashlib
import shutil
from pathlib import Path
from typing import Optional
from datetime import datetime

import httpx
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type
import structlog

from app.config import get_settings

logger = structlog.get_logger()
settings = get_settings()


class DownloadResult:
    """Result of a download operation."""

    def __init__(
        self,
        success: bool,
        file_path: Optional[str] = None,
        file_hash: Optional[str] = None,
        file_size: Optional[int] = None,
        content_type: Optional[str] = None,
        error: Optional[str] = None,
    ):
        self.success = success
        self.file_path = file_path
        self.file_hash = file_hash
        self.file_size = file_size
        self.content_type = content_type
        self.error = error


class MRFDownloader:
    """Downloads and prepares MRF files for parsing."""

    def __init__(self, data_dir: str = None):
        self.data_dir = Path(data_dir or settings.data_dir)
        self.raw_dir = self.data_dir / "raw"
        self.raw_dir.mkdir(parents=True, exist_ok=True)

    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=1, min=4, max=60),
        retry=retry_if_exception_type((httpx.HTTPError, httpx.TimeoutException)),
    )
    def download(self, url: str, hospital_id: str) -> DownloadResult:
        """
        Download an MRF file from URL.

        Args:
            url: URL of the MRF file
            hospital_id: Hospital identifier for organizing files

        Returns:
            DownloadResult with file path and metadata
        """
        logger.info("starting_download", url=url, hospital_id=hospital_id)

        # Create destination directory
        timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
        dest_dir = self.raw_dir / hospital_id / timestamp
        dest_dir.mkdir(parents=True, exist_ok=True)

        try:
            # Download with streaming
            with httpx.Client(timeout=settings.download_timeout_seconds, follow_redirects=True) as client:
                with client.stream("GET", url) as response:
                    response.raise_for_status()

                    content_type = response.headers.get("content-type", "")
                    content_disposition = response.headers.get("content-disposition", "")

                    # Determine filename
                    filename = self._extract_filename(url, content_disposition, content_type)
                    dest_path = dest_dir / filename

                    # Download and compute hash
                    hasher = hashlib.sha256()
                    total_size = 0

                    with open(dest_path, "wb") as f:
                        for chunk in response.iter_bytes(chunk_size=8192):
                            f.write(chunk)
                            hasher.update(chunk)
                            total_size += len(chunk)

                    file_hash = hasher.hexdigest()

            logger.info(
                "download_complete",
                file_path=str(dest_path),
                file_size=total_size,
                file_hash=file_hash[:16],
            )

            # Decompress if needed
            final_path = self._decompress_if_needed(dest_path)

            return DownloadResult(
                success=True,
                file_path=str(final_path),
                file_hash=file_hash,
                file_size=total_size,
                content_type=content_type,
            )

        except httpx.HTTPStatusError as e:
            error_msg = f"HTTP {e.response.status_code}: {e.response.reason_phrase}"
            logger.error("download_failed", error=error_msg, url=url)
            return DownloadResult(success=False, error=error_msg)

        except Exception as e:
            logger.error("download_error", error=str(e), url=url)
            return DownloadResult(success=False, error=str(e))

    def _extract_filename(self, url: str, content_disposition: str, content_type: str) -> str:
        """Extract or generate filename from response."""
        # Try content-disposition header
        if "filename=" in content_disposition:
            parts = content_disposition.split("filename=")
            if len(parts) > 1:
                filename = parts[1].strip('"\'')
                return filename

        # Try URL path
        url_path = url.split("?")[0]
        url_filename = url_path.split("/")[-1]
        if url_filename and "." in url_filename:
            return url_filename

        # Generate based on content type
        ext_map = {
            "application/json": ".json",
            "text/csv": ".csv",
            "application/gzip": ".json.gz",
            "application/x-gzip": ".json.gz",
        }

        ext = ext_map.get(content_type.split(";")[0], ".dat")
        return f"mrf_file{ext}"

    def _decompress_if_needed(self, file_path: Path) -> Path:
        """Decompress gzipped files."""
        if file_path.suffix == ".gz":
            decompressed_path = file_path.with_suffix("")

            logger.info("decompressing", source=str(file_path), dest=str(decompressed_path))

            with gzip.open(file_path, "rb") as f_in:
                with open(decompressed_path, "wb") as f_out:
                    shutil.copyfileobj(f_in, f_out)

            # Remove compressed file
            file_path.unlink()

            return decompressed_path

        return file_path
