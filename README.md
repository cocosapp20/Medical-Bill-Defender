# Medical Bill Defender

**Stop Overpaying for Healthcare.**

Search real hospital price files. See the markup. Avoid surprise bills.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Status](https://img.shields.io/badge/status-MVP-yellow.svg)

## Overview

Medical Bill Defender is a web application that helps patients understand and compare hospital pricing before procedures. It uses publicly available hospital price transparency data (Machine Readable Files) to show:

- **Published Prices**: Cash prices and payer-negotiated rates
- **Markup Analysis**: How hospital rates compare to baselines
- **Risk Assessment**: Hidden charges and surprise billing risks
- **Questions Checklist**: Actionable questions to ask your provider

## Quick Start

### Prerequisites

- Docker and Docker Compose
- Node.js 20+ (for local frontend development)
- Python 3.11+ (for local backend development)

### Run with Docker

```bash
# Clone the repository
cd medical-bill-defender

# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Access the app
# Frontend: http://localhost:3000
# Backend API: http://localhost:8000
# API Docs: http://localhost:8000/docs
```

### Local Development

**Backend:**

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Set environment variables
export DATABASE_URL="postgresql://mbd_user:mbd_password@localhost:5432/medical_bill_defender"
export REDIS_URL="redis://localhost:6379/0"

# Run the server
uvicorn app.main:app --reload --port 8000
```

**Frontend:**

```bash
cd frontend

# Install dependencies
npm install

# Set environment variables
export NEXT_PUBLIC_API_URL="http://localhost:8000"

# Run development server
npm run dev
```

### Run Ingestion Script

Test the MRF parsing with a real hospital file:

```bash
cd backend

# List available sample hospitals
python scripts/run_ingestion.py --list-samples

# Run ingestion for a sample hospital
python scripts/run_ingestion.py --sample rush-chicago

# Or provide a custom URL
python scripts/run_ingestion.py \
  --url "https://example.com/hospital-charges.csv" \
  --hospital-id "my-hospital" \
  --hospital-name "My Hospital"
```

## Project Structure

```
medical-bill-defender/
├── backend/
│   ├── app/
│   │   ├── api/v1/           # FastAPI endpoints
│   │   ├── db/               # Database models
│   │   ├── services/         # Business logic
│   │   └── ingestion/        # MRF parsing pipeline
│   │       └── adapters/     # Format-specific parsers
│   ├── scripts/              # CLI utilities
│   ├── tests/                # Test suite
│   └── alembic/              # Database migrations
├── frontend/
│   └── src/
│       ├── app/              # Next.js pages
│       ├── components/       # React components
│       ├── lib/              # Utilities and API client
│       └── hooks/            # Custom React hooks
├── data/                     # Downloaded MRF files
└── docker-compose.yml
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/search` | GET | Search hospitals by procedure and location |
| `/api/v1/hospitals/{id}` | GET | Get hospital details with pricing |
| `/api/v1/procedures/suggest` | GET | Autocomplete for procedure search |
| `/api/v1/admin/ingest` | POST | Trigger data ingestion (admin) |
| `/api/v1/admin/ingestion-runs` | GET | List ingestion runs (admin) |
| `/health` | GET | Health check |

## Environment Variables

### Backend

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `postgresql://...` | PostgreSQL connection string |
| `REDIS_URL` | `redis://localhost:6379/0` | Redis connection string |
| `ENVIRONMENT` | `development` | Environment name |
| `ADMIN_API_KEY` | `dev-admin-key...` | Admin API authentication |
| `DATA_DIR` | `/data` | Directory for MRF files |

### Frontend

| Variable | Default | Description |
|----------|---------|-------------|
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Backend API URL |

## Architecture

### Data Pipeline

```
Hospital MRF → Download → Adapter → Normalize → Validate → PostgreSQL
                              ↓
                    Format Detection
                    (JSON/CSV/Custom)
```

### Tech Stack

- **Frontend**: Next.js 14, React, TypeScript, Tailwind CSS, Framer Motion
- **Backend**: FastAPI, Python 3.11, SQLAlchemy
- **Database**: PostgreSQL 15
- **Cache**: Redis 7
- **Containerization**: Docker, Docker Compose

## Known Limitations

### Data Limitations

1. **Coverage**: MVP only includes hospitals with accessible, well-formatted MRFs
2. **Recency**: Data freshness depends on hospital update frequency (legally required annually)
3. **Completeness**: Not all procedures or payers available at every hospital
4. **Accuracy**: Hospital-reported data may contain errors; we flag but don't correct

### Technical Limitations

1. **No Real-time Verification**: Prices shown are from MRF snapshots, not live queries
2. **No Insurance Eligibility**: Cannot verify actual coverage or deductible status
3. **Professional Fees**: Most MRFs only include facility fees, not physician fees
4. **DRG Bundles**: Inpatient bundles (DRGs) not yet fully supported

### Risk Score Limitations

1. **Rule-based**: Risk scoring uses heuristics, not ML predictions
2. **Network Status**: OON risk based on historical patterns, not real-time network checks
3. **Regional Variation**: Risk factors calibrated for US national averages

## Roadmap

### Phase 1 (MVP - Current)
- [x] Core search functionality
- [x] Hospital detail pages
- [x] Basic risk scoring
- [x] MRF ingestion pipeline
- [x] Mock data demonstration

### Phase 2 (Next)
- [ ] Full database persistence
- [ ] Payer name fuzzy matching
- [ ] Baseline calculations from aggregated data
- [ ] User accounts and saved searches
- [ ] Email alerts for price changes

### Phase 3 (Future)
- [ ] ML-based procedure mapping
- [ ] ML-based risk scoring
- [ ] Insurance plan integration (via APIs)
- [ ] Mobile apps
- [ ] Provider fee estimation
- [ ] Cost estimation with deductibles

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## Legal Disclaimer

This tool provides educational information based on publicly available hospital price transparency data. It is NOT:

- A guarantee of actual costs
- Medical advice
- Legal advice
- Insurance coverage verification

Always verify pricing, coverage, and network status directly with your healthcare provider and insurance company before any procedure.

## License

MIT License - see [LICENSE](LICENSE) for details.

## Acknowledgments

- CMS Hospital Price Transparency Rule for making this data public
- Hospital systems that publish compliant, well-formatted MRF files
- The open source community for the amazing tools we build on
