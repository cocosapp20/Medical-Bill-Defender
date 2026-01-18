"""Link MRI procedure codes to MRI family."""
import sys
sys.path.insert(0, '/Users/coltsapp/medical-bill-defender/backend')

from app.db.database import SessionLocal
from app.db.models import ProcedureFamily, ProcedureCode
from sqlalchemy import func

db = SessionLocal()

# Get MRI family
mri_family = db.query(ProcedureFamily).filter(ProcedureFamily.name == 'MRI').first()
print(f'MRI Family ID: {mri_family.id}')

# Find all MRI-related procedure codes
mri_codes = db.query(ProcedureCode).filter(
    func.lower(ProcedureCode.short_description).like('%mri%') |
    func.lower(ProcedureCode.short_description).like('%magnetic resonance%')
).all()

print(f'Found {len(mri_codes)} MRI-related procedure codes')

# Update them to link to MRI family
updated = 0
for code in mri_codes:
    if code.family_id != mri_family.id:
        code.family_id = mri_family.id
        updated += 1
        print(f'  Linked: {code.code} - {code.short_description[:50]}')

# Set a primary code for the family (70553 is common MRI brain w/wo contrast)
primary = db.query(ProcedureCode).filter(ProcedureCode.code == '70553').first()
if primary:
    primary.is_primary_for_family = True
    print(f'\nSet primary code: {primary.code} - {primary.short_description}')

db.commit()
print(f'\nUpdated {updated} codes to link to MRI family')

# Verify
linked = db.query(ProcedureCode).filter(ProcedureCode.family_id == mri_family.id).count()
print(f'Total codes now linked to MRI family: {linked}')

db.close()
