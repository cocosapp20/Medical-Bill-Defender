"""Hospital detail service for querying hospital and pricing data."""

from decimal import Decimal
from typing import Optional, Dict, Any, List
from uuid import UUID

import structlog
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.db.models import (
    Hospital,
    HospitalLocation,
    HospitalSystem,
    HospitalDataQuality,
    ProcedureCode,
    ProcedureFamily,
    CashPrice,
    NegotiatedRate,
    Payer,
    PayerAlias,
    ProcedureBaseline,
)
from app.services.checklist import ChecklistGenerator

logger = structlog.get_logger()


class HospitalService:
    """Service for retrieving hospital details and pricing."""

    def __init__(self, db: Session):
        self.db = db
        self.checklist_generator = ChecklistGenerator()

    def get_hospital_detail(
        self,
        hospital_id: UUID,
        procedure: Optional[str] = None,
        payer: Optional[str] = None,
    ) -> Optional[Dict[str, Any]]:
        """
        Get detailed hospital information with pricing breakdown.

        Args:
            hospital_id: UUID of the hospital
            procedure: Optional procedure name/code to show pricing for
            payer: Optional payer name to filter rates

        Returns:
            Dictionary with hospital details, pricing, and risk assessment
        """
        logger.info(
            "get_hospital_detail",
            hospital_id=str(hospital_id),
            procedure=procedure,
            payer=payer,
        )

        # Get hospital
        hospital = self.db.query(Hospital).filter(Hospital.id == hospital_id).first()
        if not hospital:
            return None

        # Get related data
        system = hospital.system
        locations = self.db.query(HospitalLocation).filter(
            HospitalLocation.hospital_id == hospital_id
        ).all()
        quality = self.db.query(HospitalDataQuality).filter(
            HospitalDataQuality.hospital_id == hospital_id
        ).first()

        # Build hospital info
        hospital_info = {
            "id": str(hospital.id),
            "name": hospital.name,
            "system_name": system.name if system else None,
            "facility_type": hospital.facility_type,
            "website": hospital.website_url,
            "locations": [
                {
                    "address": f"{loc.address_line1}, {loc.city}, {loc.state} {loc.zip_code}",
                    "city": loc.city,
                    "state": loc.state,
                    "zip_code": loc.zip_code,
                    "latitude": float(loc.latitude) if loc.latitude else None,
                    "longitude": float(loc.longitude) if loc.longitude else None,
                    "is_primary": loc.is_primary,
                }
                for loc in locations
            ],
        }

        # Build data quality info
        data_quality = {
            "confidence_tier": quality.confidence_tier if quality else "low",
            "confidence_score": int(quality.avg_quality_score or 50) if quality else 50,
            "last_updated": quality.last_successful_ingestion.strftime("%Y-%m-%d") if quality and quality.last_successful_ingestion else None,
            "mrf_source": hospital.mrf_url,
            "total_procedures": quality.total_procedures if quality else 0,
            "total_payers": quality.total_payers if quality else 0,
            "completeness": {
                "has_cash_prices": quality.has_cash_prices if quality else False,
                "has_negotiated_rates": quality.has_negotiated_rates if quality else False,
                "payer_coverage_percent": int((quality.total_payers / 12) * 100) if quality and quality.total_payers else 0,
            },
        }

        # Get procedure pricing if specified
        procedure_pricing = None
        if procedure:
            procedure_pricing = self._get_procedure_pricing(hospital_id, procedure, payer, quality)

        # Get available payers
        available_payers = self._get_available_payers(hospital_id)

        return {
            "hospital": hospital_info,
            "data_quality": data_quality,
            "procedure_pricing": procedure_pricing,
            "available_payers": available_payers,
        }

    def _get_procedure_pricing(
        self,
        hospital_id: UUID,
        procedure_search: str,
        payer_search: Optional[str],
        quality: Optional[HospitalDataQuality],
    ) -> Optional[Dict[str, Any]]:
        """Get pricing details for a specific procedure."""
        # Find procedure
        procedure = self._find_procedure(procedure_search)
        if not procedure:
            return None

        procedure_code_id = procedure.id

        # Get cash price
        cash_price = (
            self.db.query(CashPrice)
            .filter(
                CashPrice.hospital_id == hospital_id,
                CashPrice.procedure_code_id == procedure_code_id,
            )
            .first()
        )

        if not cash_price:
            return None

        # Get negotiated rates
        neg_rates_query = (
            self.db.query(NegotiatedRate, Payer)
            .join(Payer)
            .filter(
                NegotiatedRate.hospital_id == hospital_id,
                NegotiatedRate.procedure_code_id == procedure_code_id,
            )
        )

        # Filter by payer if specified
        payer_matched = None
        if payer_search:
            payer_obj = self._find_payer(payer_search)
            if payer_obj:
                neg_rates_query = neg_rates_query.filter(NegotiatedRate.payer_id == payer_obj.id)
                payer_matched = payer_obj.display_name or payer_obj.canonical_name

        negotiated_rates = neg_rates_query.limit(10).all()

        # Build negotiated rates list
        rates_list = []
        for neg_rate, payer in negotiated_rates:
            rates_list.append({
                "payer": payer.display_name or payer.canonical_name,
                "plan": neg_rate.plan_name,
                "rate": float(neg_rate.negotiated_rate) if neg_rate.negotiated_rate else None,
                "rate_type": neg_rate.rate_type,
                "effective_date": neg_rate.effective_date.strftime("%Y-%m-%d") if neg_rate.effective_date else None,
            })

        # Calculate rate ratio
        cash_value = cash_price.discounted_cash_price or cash_price.gross_charge
        avg_negotiated = None
        if rates_list:
            valid_rates = [r["rate"] for r in rates_list if r["rate"]]
            if valid_rates:
                avg_negotiated = sum(valid_rates) / len(valid_rates)

        rate_ratio = 1.0
        premium_percent = 0.0
        if avg_negotiated and cash_value:
            rate_ratio = float(avg_negotiated) / float(cash_value)
            premium_percent = (rate_ratio - 1) * 100

        # Calculate risk assessment with dynamic checklist
        risk_assessment = self._calculate_risk_assessment(
            procedure=procedure,
            cash_price=cash_price,
            rate_ratio=rate_ratio,
            quality=quality,
            has_payer=payer_search is not None,
        )

        # Get procedure info
        family_name = None
        if procedure.family:
            family_name = procedure.family.name

        return {
            "procedure": {
                "code": procedure.code,
                "code_type": procedure.code_type,
                "description": procedure.description,
                "family": family_name,
            },
            "cash_prices": {
                "gross_charge": float(cash_price.gross_charge) if cash_price.gross_charge else None,
                "discounted_cash": float(cash_price.discounted_cash_price) if cash_price.discounted_cash_price else None,
                "minimum": float(cash_price.minimum_price) if cash_price.minimum_price else float(cash_value * Decimal("0.85")),
                "maximum": float(cash_price.maximum_price) if cash_price.maximum_price else float(cash_value * Decimal("1.15")),
            },
            "negotiated_rates": rates_list,
            "rate_ratio": {
                "ratio": round(rate_ratio, 2),
                "premium_percent": round(premium_percent, 0),
                "baseline_type": "discounted_cash",
                "baseline_value": float(cash_value) if cash_value else None,
                "confidence": quality.confidence_tier if quality else "low",
            },
            "risk_assessment": risk_assessment,
        }

    def _calculate_risk_assessment(
        self,
        procedure: ProcedureCode,
        cash_price: CashPrice,
        rate_ratio: float,
        quality: Optional[HospitalDataQuality],
        has_payer: bool,
    ) -> Dict[str, Any]:
        """Calculate risk assessment with dynamic checklist."""
        # Get procedure name for risk calculation
        procedure_name = procedure.family.name if procedure.family else procedure.short_description or procedure.description

        # Determine if inpatient based on setting
        is_inpatient = cash_price.setting == "inpatient" if cash_price.setting else True

        # Calculate base risk score
        risk_score = 0.0
        risk_drivers = []

        # Procedure type risk
        proc_lower = procedure_name.lower() if procedure_name else ""

        if any(kw in proc_lower for kw in ["replacement", "fusion", "section"]):
            risk_score += 4.0
            risk_drivers.append("Major surgical procedure with multiple specialist involvement")

        if any(kw in proc_lower for kw in ["knee", "hip", "shoulder"]):
            risk_score += 1.5
            risk_drivers.append("Orthopedic procedures often have separate implant charges")

        if any(kw in proc_lower for kw in ["cesarean", "delivery"]):
            risk_score += 2.0
            risk_drivers.append("Labor/delivery may involve unexpected NICU or specialist fees")

        if any(kw in proc_lower for kw in ["spinal", "spine"]):
            risk_score += 2.5
            risk_drivers.append("Spinal procedures frequently involve expensive hardware")

        if any(kw in proc_lower for kw in ["cardiac", "cath"]):
            risk_score += 2.0
            risk_drivers.append("Cardiovascular procedures may require additional interventions")

        # Rate ratio risk
        if rate_ratio > 3.0:
            risk_score += 2.5
            risk_drivers.append(f"High markup ({int((rate_ratio-1)*100)}%) suggests aggressive pricing")
        elif rate_ratio > 2.0:
            risk_score += 1.5
            risk_drivers.append(f"Above-average markup ({int((rate_ratio-1)*100)}%) compared to cash price")

        # Data quality risk
        if quality:
            if quality.confidence_tier == "low":
                risk_score += 2.0
                risk_drivers.append("Limited pricing data available - request written estimate")
            elif quality.confidence_tier == "medium":
                risk_score += 1.0

        # Inpatient risk
        if is_inpatient:
            risk_score += 1.0
            risk_drivers.append("Inpatient stay may include additional facility and ancillary fees")

        # Add baseline risk for all procedures
        if not risk_drivers:
            risk_drivers.append("Standard procedure with typical billing practices")

        # Cap risk score
        risk_score = min(risk_score, 10.0)

        # Determine tier
        if risk_score <= 3:
            risk_tier = "low"
            risk_label = "Low Risk"
        elif risk_score <= 6:
            risk_tier = "medium"
            risk_label = "Moderate Risk"
        else:
            risk_tier = "high"
            risk_label = "High Risk"

        # Generate dynamic checklist
        checklist = self.checklist_generator.generate_checklist(
            procedure_name=procedure_name or "Unknown Procedure",
            procedure_code=procedure.code,
            risk_score=risk_score,
            risk_tier=risk_tier,
            risk_drivers=risk_drivers,
            rate_ratio=rate_ratio,
            has_payer=has_payer,
            confidence_tier=quality.confidence_tier if quality else "low",
            is_inpatient=is_inpatient,
        )

        # Build risk driver objects
        driver_objects = []
        for i, driver in enumerate(risk_drivers[:3]):
            explanation = checklist.get("explanations", [])[i]["text"] if i < len(checklist.get("explanations", [])) else None
            driver_objects.append({
                "label": driver.split(" - ")[0] if " - " in driver else driver[:50],
                "description": driver,
                "explanation": explanation,
            })

        return {
            "score": round(risk_score, 1),
            "tier": risk_tier,
            "tier_label": risk_label,
            "drivers": driver_objects,
            "questions_to_ask": checklist["questions"][:8],  # Top 8 questions
            "disclaimer": checklist["disclaimer"],
        }

    def _find_procedure(self, search_term: str) -> Optional[ProcedureCode]:
        """Find procedure by name or code."""
        search_lower = search_term.lower().strip()

        # Try exact code match
        code = (
            self.db.query(ProcedureCode)
            .filter(func.lower(ProcedureCode.code) == search_lower)
            .first()
        )
        if code:
            return code

        # Try family name match
        family = (
            self.db.query(ProcedureFamily)
            .filter(func.lower(ProcedureFamily.name).contains(search_lower))
            .first()
        )
        if family:
            primary = (
                self.db.query(ProcedureCode)
                .filter(
                    ProcedureCode.family_id == family.id,
                    ProcedureCode.is_primary_for_family == True,
                )
                .first()
            )
            if primary:
                return primary

        # Try search terms
        family = (
            self.db.query(ProcedureFamily)
            .filter(ProcedureFamily.common_search_terms.any(search_lower))
            .first()
        )
        if family:
            primary = (
                self.db.query(ProcedureCode)
                .filter(
                    ProcedureCode.family_id == family.id,
                    ProcedureCode.is_primary_for_family == True,
                )
                .first()
            )
            if primary:
                return primary

        # Try description match
        code = (
            self.db.query(ProcedureCode)
            .filter(func.lower(ProcedureCode.short_description).contains(search_lower))
            .first()
        )
        if code:
            return code

        # Try partial word match
        for word in search_lower.split():
            if len(word) > 3:
                family = (
                    self.db.query(ProcedureFamily)
                    .filter(func.lower(ProcedureFamily.name).contains(word))
                    .first()
                )
                if family:
                    primary = (
                        self.db.query(ProcedureCode)
                        .filter(
                            ProcedureCode.family_id == family.id,
                            ProcedureCode.is_primary_for_family == True,
                        )
                        .first()
                    )
                    if primary:
                        return primary

        return None

    def _find_payer(self, payer_name: str) -> Optional[Payer]:
        """Find payer by name or alias."""
        payer_lower = payer_name.lower().strip()

        # Try canonical name
        payer = (
            self.db.query(Payer)
            .filter(func.lower(Payer.canonical_name).contains(payer_lower))
            .first()
        )
        if payer:
            return payer

        # Try display name
        payer = (
            self.db.query(Payer)
            .filter(func.lower(Payer.display_name).contains(payer_lower))
            .first()
        )
        if payer:
            return payer

        # Try aliases
        alias = (
            self.db.query(PayerAlias)
            .filter(func.lower(PayerAlias.alias).contains(payer_lower))
            .first()
        )
        if alias:
            return alias.payer

        return None

    def _get_available_payers(self, hospital_id: UUID) -> List[Dict[str, Any]]:
        """Get list of payers with pricing data for this hospital."""
        payers = (
            self.db.query(
                Payer.id,
                Payer.display_name,
                Payer.canonical_name,
                func.count(NegotiatedRate.id).label("procedure_count"),
            )
            .join(NegotiatedRate, Payer.id == NegotiatedRate.payer_id)
            .filter(NegotiatedRate.hospital_id == hospital_id)
            .group_by(Payer.id)
            .order_by(func.count(NegotiatedRate.id).desc())
            .all()
        )

        return [
            {
                "id": str(p.id),
                "name": p.display_name or p.canonical_name,
                "procedure_count": p.procedure_count,
            }
            for p in payers
        ]
