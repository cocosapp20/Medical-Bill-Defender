"""Adapter registry for automatic format detection."""

from typing import Optional
from pathlib import Path

from app.ingestion.adapters.base import BaseAdapter
from app.ingestion.adapters.cms_json import CMSJsonAdapter
from app.ingestion.adapters.cms_csv import CMSCsvAdapter

import structlog

logger = structlog.get_logger()


class AdapterRegistry:
    """Registry of available MRF format adapters."""

    def __init__(self):
        self.adapters: list[BaseAdapter] = []
        self._register_default_adapters()

    def _register_default_adapters(self):
        """Register built-in adapters."""
        self.register(CMSJsonAdapter())
        self.register(CMSCsvAdapter())

    def register(self, adapter: BaseAdapter):
        """Register a new adapter."""
        self.adapters.append(adapter)
        logger.info("adapter_registered", adapter=adapter.name)

    def detect_adapter(self, file_path: str) -> Optional[BaseAdapter]:
        """
        Detect the appropriate adapter for a file.

        Args:
            file_path: Path to the MRF file

        Returns:
            Matching adapter or None if no adapter can handle the file
        """
        path = Path(file_path)

        if not path.exists():
            logger.error("file_not_found", file_path=file_path)
            return None

        # Read sample for probing
        try:
            with open(path, "rb") as f:
                sample = f.read(4096)
        except Exception as e:
            logger.error("failed_to_read_sample", error=str(e))
            return None

        # Try each adapter
        for adapter in self.adapters:
            try:
                if adapter.can_handle(file_path, sample):
                    logger.info("adapter_detected", adapter=adapter.name, file_path=file_path)
                    return adapter
            except Exception as e:
                logger.warning("adapter_probe_failed", adapter=adapter.name, error=str(e))

        logger.warning("no_adapter_found", file_path=file_path)
        return None

    def get_adapter_by_name(self, name: str) -> Optional[BaseAdapter]:
        """Get a specific adapter by name."""
        for adapter in self.adapters:
            if adapter.name == name:
                return adapter
        return None


# Global registry instance
registry = AdapterRegistry()


def get_adapter(file_path: str) -> Optional[BaseAdapter]:
    """Convenience function to get adapter for a file."""
    return registry.detect_adapter(file_path)
