-- Comprehensive procedure list for Medical Bill Defender

-- Add new procedure families
INSERT INTO procedure_families (id, name, body_system, description, common_search_terms) VALUES
-- Imaging
('f0000001-0000-0000-0000-000000000020', 'X-Ray', 'radiology', 'X-Ray imaging', ARRAY['xray', 'x-ray', 'radiograph']),
('f0000001-0000-0000-0000-000000000021', 'Ultrasound', 'radiology', 'Ultrasound imaging', ARRAY['ultrasound', 'sonogram', 'sonography']),
('f0000001-0000-0000-0000-000000000022', 'Mammogram', 'radiology', 'Breast imaging', ARRAY['mammogram', 'mammography', 'breast screening']),
('f0000001-0000-0000-0000-000000000023', 'PET Scan', 'radiology', 'PET imaging', ARRAY['pet scan', 'pet ct', 'positron']),
('f0000001-0000-0000-0000-000000000024', 'Bone Density Scan', 'radiology', 'DEXA scan', ARRAY['dexa', 'bone density', 'dxa', 'osteoporosis']),
-- Cardiac
('f0000001-0000-0000-0000-000000000030', 'Echocardiogram', 'cardiovascular', 'Heart ultrasound', ARRAY['echo', 'echocardiogram', 'heart ultrasound']),
('f0000001-0000-0000-0000-000000000031', 'EKG', 'cardiovascular', 'Electrocardiogram', ARRAY['ekg', 'ecg', 'electrocardiogram']),
('f0000001-0000-0000-0000-000000000032', 'Stress Test', 'cardiovascular', 'Cardiac stress test', ARRAY['stress test', 'treadmill test', 'cardiac stress']),
('f0000001-0000-0000-0000-000000000033', 'CABG', 'cardiovascular', 'Coronary artery bypass', ARRAY['cabg', 'bypass', 'heart bypass', 'coronary bypass']),
('f0000001-0000-0000-0000-000000000034', 'Pacemaker', 'cardiovascular', 'Pacemaker implant', ARRAY['pacemaker', 'cardiac device']),
('f0000001-0000-0000-0000-000000000035', 'Angioplasty', 'cardiovascular', 'Coronary angioplasty', ARRAY['angioplasty', 'stent', 'pci', 'percutaneous']),
-- Lab
('f0000001-0000-0000-0000-000000000040', 'Blood Panel', 'laboratory', 'Blood tests', ARRAY['blood test', 'blood work', 'cbc', 'metabolic panel']),
('f0000001-0000-0000-0000-000000000041', 'Pathology', 'laboratory', 'Tissue analysis', ARRAY['pathology', 'biopsy analysis', 'tissue']),
('f0000001-0000-0000-0000-000000000042', 'Drug Screening', 'laboratory', 'Drug tests', ARRAY['drug test', 'drug screen', 'toxicology']),
('f0000001-0000-0000-0000-000000000043', 'Genetic Testing', 'laboratory', 'Genetic analysis', ARRAY['genetic test', 'dna test', 'genetic screening']),
-- Orthopedic
('f0000001-0000-0000-0000-000000000050', 'ACL Repair', 'musculoskeletal', 'ACL reconstruction', ARRAY['acl', 'acl repair', 'acl reconstruction', 'knee ligament']),
('f0000001-0000-0000-0000-000000000051', 'Knee Arthroscopy', 'musculoskeletal', 'Knee scope', ARRAY['knee scope', 'knee arthroscopy', 'meniscus']),
('f0000001-0000-0000-0000-000000000052', 'Shoulder Arthroscopy', 'musculoskeletal', 'Shoulder scope', ARRAY['shoulder scope', 'shoulder arthroscopy']),
('f0000001-0000-0000-0000-000000000053', 'Carpal Tunnel Release', 'musculoskeletal', 'Carpal tunnel surgery', ARRAY['carpal tunnel', 'hand surgery', 'wrist surgery']),
('f0000001-0000-0000-0000-000000000054', 'Bunion Surgery', 'musculoskeletal', 'Bunionectomy', ARRAY['bunion', 'bunionectomy', 'foot surgery']),
('f0000001-0000-0000-0000-000000000055', 'Fracture Repair', 'musculoskeletal', 'Bone fracture repair', ARRAY['fracture', 'broken bone', 'orif']),
-- Surgery
('f0000001-0000-0000-0000-000000000060', 'Hysterectomy', 'reproductive', 'Uterus removal', ARRAY['hysterectomy', 'uterus removal']),
('f0000001-0000-0000-0000-000000000061', 'Tonsillectomy', 'ent', 'Tonsil removal', ARRAY['tonsillectomy', 'tonsils', 'adenoidectomy']),
('f0000001-0000-0000-0000-000000000062', 'Thyroidectomy', 'endocrine', 'Thyroid removal', ARRAY['thyroidectomy', 'thyroid surgery']),
('f0000001-0000-0000-0000-000000000063', 'Mastectomy', 'oncology', 'Breast removal', ARRAY['mastectomy', 'breast surgery', 'lumpectomy']),
('f0000001-0000-0000-0000-000000000064', 'Prostatectomy', 'urology', 'Prostate removal', ARRAY['prostatectomy', 'prostate surgery']),
('f0000001-0000-0000-0000-000000000065', 'Gastric Bypass', 'digestive', 'Weight loss surgery', ARRAY['gastric bypass', 'bariatric', 'weight loss surgery', 'gastric sleeve']),
('f0000001-0000-0000-0000-000000000066', 'Hemorrhoid Surgery', 'digestive', 'Hemorrhoidectomy', ARRAY['hemorrhoid', 'hemorrhoidectomy']),
-- Eye
('f0000001-0000-0000-0000-000000000071', 'Glaucoma Surgery', 'eye', 'Glaucoma treatment', ARRAY['glaucoma', 'eye pressure']),
('f0000001-0000-0000-0000-000000000072', 'Retina Surgery', 'eye', 'Retinal procedures', ARRAY['retina', 'retinal', 'macular']),
-- ENT
('f0000001-0000-0000-0000-000000000080', 'Sinus Surgery', 'ent', 'Sinus procedures', ARRAY['sinus', 'sinusitis', 'septoplasty']),
('f0000001-0000-0000-0000-000000000081', 'Ear Tubes', 'ent', 'Ear tube placement', ARRAY['ear tubes', 'myringotomy', 'tympanostomy']),
('f0000001-0000-0000-0000-000000000082', 'Cochlear Implant', 'ent', 'Hearing implant', ARRAY['cochlear', 'hearing implant']),
-- Urology
('f0000001-0000-0000-0000-000000000090', 'Kidney Stone Removal', 'urology', 'Lithotripsy', ARRAY['kidney stone', 'lithotripsy', 'ureteroscopy']),
('f0000001-0000-0000-0000-000000000091', 'Vasectomy', 'urology', 'Male sterilization', ARRAY['vasectomy', 'sterilization']),
('f0000001-0000-0000-0000-000000000092', 'Cystoscopy', 'urology', 'Bladder scope', ARRAY['cystoscopy', 'bladder scope']),
-- GI
('f0000001-0000-0000-0000-000000000100', 'ERCP', 'digestive', 'Bile duct procedure', ARRAY['ercp', 'bile duct', 'pancreatic']),
('f0000001-0000-0000-0000-000000000101', 'Liver Biopsy', 'digestive', 'Liver tissue sample', ARRAY['liver biopsy', 'hepatic']),
-- Spine
('f0000001-0000-0000-0000-000000000110', 'Discectomy', 'spine', 'Disc removal', ARRAY['discectomy', 'disc removal', 'herniated disc']),
('f0000001-0000-0000-0000-000000000111', 'Laminectomy', 'spine', 'Spinal decompression', ARRAY['laminectomy', 'spinal stenosis', 'decompression']),
('f0000001-0000-0000-0000-000000000112', 'Epidural Injection', 'spine', 'Spinal injection', ARRAY['epidural', 'steroid injection', 'nerve block']),
-- Mental Health
('f0000001-0000-0000-0000-000000000120', 'Psychiatric Evaluation', 'mental_health', 'Mental health assessment', ARRAY['psychiatric', 'mental health', 'psych eval']),
('f0000001-0000-0000-0000-000000000121', 'Psychotherapy', 'mental_health', 'Therapy sessions', ARRAY['therapy', 'counseling', 'psychotherapy']),
-- Rehab
('f0000001-0000-0000-0000-000000000130', 'Physical Therapy', 'rehabilitation', 'PT sessions', ARRAY['physical therapy', 'pt', 'rehabilitation']),
('f0000001-0000-0000-0000-000000000131', 'Occupational Therapy', 'rehabilitation', 'OT sessions', ARRAY['occupational therapy', 'ot']),
('f0000001-0000-0000-0000-000000000132', 'Speech Therapy', 'rehabilitation', 'Speech sessions', ARRAY['speech therapy', 'speech language']),
-- Emergency
('f0000001-0000-0000-0000-000000000140', 'Emergency Room Visit', 'emergency', 'ER visit', ARRAY['emergency', 'er', 'emergency room', 'urgent']),
('f0000001-0000-0000-0000-000000000141', 'Urgent Care Visit', 'emergency', 'Urgent care', ARRAY['urgent care', 'walk-in clinic']),
-- Oncology
('f0000001-0000-0000-0000-000000000150', 'Chemotherapy', 'oncology', 'Cancer treatment', ARRAY['chemotherapy', 'chemo', 'cancer treatment']),
('f0000001-0000-0000-0000-000000000151', 'Radiation Therapy', 'oncology', 'Radiation treatment', ARRAY['radiation', 'radiotherapy']),
('f0000001-0000-0000-0000-000000000152', 'Biopsy', 'oncology', 'Tissue biopsy', ARRAY['biopsy', 'tissue sample']),
-- Other
('f0000001-0000-0000-0000-000000000160', 'Sleep Study', 'sleep', 'Sleep analysis', ARRAY['sleep study', 'polysomnography', 'sleep apnea']),
('f0000001-0000-0000-0000-000000000161', 'Dialysis', 'renal', 'Kidney dialysis', ARRAY['dialysis', 'hemodialysis', 'kidney failure']),
('f0000001-0000-0000-0000-000000000162', 'Allergy Testing', 'immunology', 'Allergy tests', ARRAY['allergy test', 'allergy testing', 'skin test']),
('f0000001-0000-0000-0000-000000000163', 'Infusion Therapy', 'other', 'IV infusion', ARRAY['infusion', 'iv therapy', 'iv infusion']),
('f0000001-0000-0000-0000-000000000164', 'Wound Care', 'other', 'Wound treatment', ARRAY['wound care', 'wound treatment', 'debridement'])
ON CONFLICT (id) DO NOTHING;

-- Add procedure codes
INSERT INTO procedure_codes (id, code, code_type, description, short_description, family_id, is_primary_for_family) VALUES
-- X-Ray
('p0000001-0000-0000-0000-000000000201', '71046', 'CPT', 'X-Ray Chest 2 Views', 'Chest X-Ray', 'f0000001-0000-0000-0000-000000000020', true),
('p0000001-0000-0000-0000-000000000202', '73030', 'CPT', 'X-Ray Shoulder Complete', 'Shoulder X-Ray', 'f0000001-0000-0000-0000-000000000020', false),
('p0000001-0000-0000-0000-000000000203', '73560', 'CPT', 'X-Ray Knee Complete', 'Knee X-Ray', 'f0000001-0000-0000-0000-000000000020', false),
('p0000001-0000-0000-0000-000000000204', '72100', 'CPT', 'X-Ray Spine Lumbar Complete', 'Lumbar X-Ray', 'f0000001-0000-0000-0000-000000000020', false),
-- Ultrasound
('p0000001-0000-0000-0000-000000000211', '76856', 'CPT', 'Ultrasound Pelvis Complete', 'Pelvic Ultrasound', 'f0000001-0000-0000-0000-000000000021', true),
('p0000001-0000-0000-0000-000000000212', '76700', 'CPT', 'Ultrasound Abdomen Complete', 'Abdominal Ultrasound', 'f0000001-0000-0000-0000-000000000021', false),
('p0000001-0000-0000-0000-000000000213', '76805', 'CPT', 'Ultrasound Pregnancy', 'OB Ultrasound', 'f0000001-0000-0000-0000-000000000021', false),
-- Mammogram
('p0000001-0000-0000-0000-000000000221', '77067', 'CPT', 'Screening Mammography Bilateral', 'Screening Mammogram', 'f0000001-0000-0000-0000-000000000022', true),
('p0000001-0000-0000-0000-000000000222', '77066', 'CPT', 'Diagnostic Mammography Bilateral', 'Diagnostic Mammogram', 'f0000001-0000-0000-0000-000000000022', false),
-- PET Scan
('p0000001-0000-0000-0000-000000000231', '78815', 'CPT', 'PET Scan Skull to Thigh', 'PET Scan', 'f0000001-0000-0000-0000-000000000023', true),
-- Bone Density
('p0000001-0000-0000-0000-000000000241', '77080', 'CPT', 'DEXA Bone Density', 'Bone Density Scan', 'f0000001-0000-0000-0000-000000000024', true),
-- Cardiac
('p0000001-0000-0000-0000-000000000301', '93306', 'CPT', 'Echocardiogram Complete', 'Echocardiogram', 'f0000001-0000-0000-0000-000000000030', true),
('p0000001-0000-0000-0000-000000000311', '93000', 'CPT', 'Electrocardiogram Complete', 'EKG', 'f0000001-0000-0000-0000-000000000031', true),
('p0000001-0000-0000-0000-000000000321', '93015', 'CPT', 'Cardiovascular Stress Test', 'Stress Test', 'f0000001-0000-0000-0000-000000000032', true),
('p0000001-0000-0000-0000-000000000331', '33533', 'CPT', 'CABG Single Arterial Graft', 'Heart Bypass Surgery', 'f0000001-0000-0000-0000-000000000033', true),
('p0000001-0000-0000-0000-000000000332', '231', 'MS-DRG', 'CABG with Cardiac Cath', 'Heart Bypass (DRG)', 'f0000001-0000-0000-0000-000000000033', false),
('p0000001-0000-0000-0000-000000000341', '33208', 'CPT', 'Pacemaker Implant Dual', 'Pacemaker Implant', 'f0000001-0000-0000-0000-000000000034', true),
('p0000001-0000-0000-0000-000000000351', '92928', 'CPT', 'Coronary Stent Placement', 'Angioplasty with Stent', 'f0000001-0000-0000-0000-000000000035', true),
('p0000001-0000-0000-0000-000000000352', '247', 'MS-DRG', 'PCI with Stent', 'Angioplasty (DRG)', 'f0000001-0000-0000-0000-000000000035', false),
-- Lab
('p0000001-0000-0000-0000-000000000401', '80053', 'CPT', 'Comprehensive Metabolic Panel', 'Metabolic Panel', 'f0000001-0000-0000-0000-000000000040', true),
('p0000001-0000-0000-0000-000000000402', '85025', 'CPT', 'Complete Blood Count', 'CBC', 'f0000001-0000-0000-0000-000000000040', false),
('p0000001-0000-0000-0000-000000000403', '80061', 'CPT', 'Lipid Panel', 'Lipid Panel', 'f0000001-0000-0000-0000-000000000040', false),
('p0000001-0000-0000-0000-000000000404', '84443', 'CPT', 'Thyroid TSH Test', 'TSH Test', 'f0000001-0000-0000-0000-000000000040', false),
('p0000001-0000-0000-0000-000000000405', '83036', 'CPT', 'Hemoglobin A1c', 'A1c Test', 'f0000001-0000-0000-0000-000000000040', false),
('p0000001-0000-0000-0000-000000000411', '88305', 'CPT', 'Surgical Pathology', 'Pathology Analysis', 'f0000001-0000-0000-0000-000000000041', true),
('p0000001-0000-0000-0000-000000000421', '80305', 'CPT', 'Drug Test Presumptive', 'Drug Screen', 'f0000001-0000-0000-0000-000000000042', true),
('p0000001-0000-0000-0000-000000000431', '81479', 'CPT', 'Genetic Testing', 'Genetic Test', 'f0000001-0000-0000-0000-000000000043', true),
-- Orthopedic
('p0000001-0000-0000-0000-000000000501', '29888', 'CPT', 'ACL Reconstruction', 'ACL Repair', 'f0000001-0000-0000-0000-000000000050', true),
('p0000001-0000-0000-0000-000000000511', '29881', 'CPT', 'Knee Arthroscopy Meniscectomy', 'Knee Arthroscopy', 'f0000001-0000-0000-0000-000000000051', true),
('p0000001-0000-0000-0000-000000000521', '29826', 'CPT', 'Shoulder Arthroscopy', 'Shoulder Arthroscopy', 'f0000001-0000-0000-0000-000000000052', true),
('p0000001-0000-0000-0000-000000000531', '64721', 'CPT', 'Carpal Tunnel Release', 'Carpal Tunnel Surgery', 'f0000001-0000-0000-0000-000000000053', true),
('p0000001-0000-0000-0000-000000000541', '28296', 'CPT', 'Bunionectomy', 'Bunion Surgery', 'f0000001-0000-0000-0000-000000000054', true),
('p0000001-0000-0000-0000-000000000551', '27236', 'CPT', 'Open Treatment Femoral Fracture', 'Hip Fracture Repair', 'f0000001-0000-0000-0000-000000000055', true),
('p0000001-0000-0000-0000-000000000552', '480', 'MS-DRG', 'Hip Fracture', 'Hip Fracture (DRG)', 'f0000001-0000-0000-0000-000000000055', false),
-- Surgery
('p0000001-0000-0000-0000-000000000601', '58571', 'CPT', 'Laparoscopic Hysterectomy', 'Hysterectomy', 'f0000001-0000-0000-0000-000000000060', true),
('p0000001-0000-0000-0000-000000000602', '742', 'MS-DRG', 'Uterine Procedures', 'Hysterectomy (DRG)', 'f0000001-0000-0000-0000-000000000060', false),
('p0000001-0000-0000-0000-000000000611', '42826', 'CPT', 'Tonsillectomy', 'Tonsillectomy', 'f0000001-0000-0000-0000-000000000061', true),
('p0000001-0000-0000-0000-000000000621', '60240', 'CPT', 'Thyroidectomy Total', 'Thyroidectomy', 'f0000001-0000-0000-0000-000000000062', true),
('p0000001-0000-0000-0000-000000000631', '19303', 'CPT', 'Mastectomy Simple', 'Mastectomy', 'f0000001-0000-0000-0000-000000000063', true),
('p0000001-0000-0000-0000-000000000632', '19301', 'CPT', 'Lumpectomy', 'Lumpectomy', 'f0000001-0000-0000-0000-000000000063', false),
('p0000001-0000-0000-0000-000000000641', '55866', 'CPT', 'Laparoscopic Prostatectomy', 'Prostatectomy', 'f0000001-0000-0000-0000-000000000064', true),
('p0000001-0000-0000-0000-000000000651', '43644', 'CPT', 'Laparoscopic Gastric Bypass', 'Gastric Bypass', 'f0000001-0000-0000-0000-000000000065', true),
('p0000001-0000-0000-0000-000000000652', '43775', 'CPT', 'Laparoscopic Gastric Sleeve', 'Gastric Sleeve', 'f0000001-0000-0000-0000-000000000065', false),
('p0000001-0000-0000-0000-000000000661', '46260', 'CPT', 'Hemorrhoidectomy', 'Hemorrhoid Surgery', 'f0000001-0000-0000-0000-000000000066', true),
-- Eye
('p0000001-0000-0000-0000-000000000711', '66821', 'CPT', 'Glaucoma Laser', 'Glaucoma Surgery', 'f0000001-0000-0000-0000-000000000071', true),
('p0000001-0000-0000-0000-000000000721', '67036', 'CPT', 'Vitrectomy', 'Retina Surgery', 'f0000001-0000-0000-0000-000000000072', true),
-- ENT
('p0000001-0000-0000-0000-000000000801', '31276', 'CPT', 'Endoscopic Sinus Surgery', 'Sinus Surgery', 'f0000001-0000-0000-0000-000000000080', true),
('p0000001-0000-0000-0000-000000000802', '30520', 'CPT', 'Septoplasty', 'Septoplasty', 'f0000001-0000-0000-0000-000000000080', false),
('p0000001-0000-0000-0000-000000000811', '69436', 'CPT', 'Ear Tubes', 'Ear Tubes', 'f0000001-0000-0000-0000-000000000081', true),
('p0000001-0000-0000-0000-000000000821', '69930', 'CPT', 'Cochlear Implant', 'Cochlear Implant', 'f0000001-0000-0000-0000-000000000082', true),
-- Urology
('p0000001-0000-0000-0000-000000000901', '52356', 'CPT', 'Kidney Stone Removal', 'Kidney Stone Removal', 'f0000001-0000-0000-0000-000000000090', true),
('p0000001-0000-0000-0000-000000000902', '50590', 'CPT', 'ESWL Lithotripsy', 'ESWL', 'f0000001-0000-0000-0000-000000000090', false),
('p0000001-0000-0000-0000-000000000911', '55250', 'CPT', 'Vasectomy', 'Vasectomy', 'f0000001-0000-0000-0000-000000000091', true),
('p0000001-0000-0000-0000-000000000921', '52000', 'CPT', 'Cystoscopy', 'Cystoscopy', 'f0000001-0000-0000-0000-000000000092', true),
-- GI
('p0000001-0000-0000-0000-000000001001', '43264', 'CPT', 'ERCP', 'ERCP', 'f0000001-0000-0000-0000-000000000100', true),
('p0000001-0000-0000-0000-000000001011', '47000', 'CPT', 'Liver Biopsy', 'Liver Biopsy', 'f0000001-0000-0000-0000-000000000101', true),
-- Spine
('p0000001-0000-0000-0000-000000001101', '63030', 'CPT', 'Lumbar Discectomy', 'Discectomy', 'f0000001-0000-0000-0000-000000000110', true),
('p0000001-0000-0000-0000-000000001111', '63047', 'CPT', 'Lumbar Laminectomy', 'Laminectomy', 'f0000001-0000-0000-0000-000000000111', true),
('p0000001-0000-0000-0000-000000001121', '62322', 'CPT', 'Epidural Injection Lumbar', 'Epidural Injection', 'f0000001-0000-0000-0000-000000000112', true),
-- Mental Health
('p0000001-0000-0000-0000-000000001201', '90792', 'CPT', 'Psychiatric Evaluation', 'Psychiatric Evaluation', 'f0000001-0000-0000-0000-000000000120', true),
('p0000001-0000-0000-0000-000000001211', '90837', 'CPT', 'Psychotherapy 60min', 'Therapy Session', 'f0000001-0000-0000-0000-000000000121', true),
('p0000001-0000-0000-0000-000000001212', '90834', 'CPT', 'Psychotherapy 45min', 'Therapy (45min)', 'f0000001-0000-0000-0000-000000000121', false),
-- Rehab
('p0000001-0000-0000-0000-000000001301', '97110', 'CPT', 'Therapeutic Exercises', 'Physical Therapy', 'f0000001-0000-0000-0000-000000000130', true),
('p0000001-0000-0000-0000-000000001311', '97530', 'CPT', 'Therapeutic Activities', 'Occupational Therapy', 'f0000001-0000-0000-0000-000000000131', true),
('p0000001-0000-0000-0000-000000001321', '92507', 'CPT', 'Speech Therapy', 'Speech Therapy', 'f0000001-0000-0000-0000-000000000132', true),
-- Emergency
('p0000001-0000-0000-0000-000000001401', '99285', 'CPT', 'ER Visit Level 5', 'ER Visit High', 'f0000001-0000-0000-0000-000000000140', true),
('p0000001-0000-0000-0000-000000001402', '99284', 'CPT', 'ER Visit Level 4', 'ER Visit Moderate', 'f0000001-0000-0000-0000-000000000140', false),
('p0000001-0000-0000-0000-000000001403', '99283', 'CPT', 'ER Visit Level 3', 'ER Visit Low', 'f0000001-0000-0000-0000-000000000140', false),
('p0000001-0000-0000-0000-000000001411', '99214', 'CPT', 'Office Visit Established', 'Urgent Care Visit', 'f0000001-0000-0000-0000-000000000141', true),
-- Oncology
('p0000001-0000-0000-0000-000000001501', '96413', 'CPT', 'Chemotherapy Infusion', 'Chemotherapy', 'f0000001-0000-0000-0000-000000000150', true),
('p0000001-0000-0000-0000-000000001511', '77386', 'CPT', 'Radiation Therapy IMRT', 'Radiation Therapy', 'f0000001-0000-0000-0000-000000000151', true),
('p0000001-0000-0000-0000-000000001521', '10021', 'CPT', 'Fine Needle Biopsy', 'Needle Biopsy', 'f0000001-0000-0000-0000-000000000152', true),
-- Other
('p0000001-0000-0000-0000-000000001601', '95810', 'CPT', 'Sleep Study', 'Sleep Study', 'f0000001-0000-0000-0000-000000000160', true),
('p0000001-0000-0000-0000-000000001611', '90935', 'CPT', 'Hemodialysis', 'Dialysis Session', 'f0000001-0000-0000-0000-000000000161', true),
('p0000001-0000-0000-0000-000000001621', '95004', 'CPT', 'Allergy Skin Tests', 'Allergy Testing', 'f0000001-0000-0000-0000-000000000162', true),
('p0000001-0000-0000-0000-000000001631', '96365', 'CPT', 'IV Infusion First Hour', 'IV Infusion', 'f0000001-0000-0000-0000-000000000163', true),
('p0000001-0000-0000-0000-000000001641', '97597', 'CPT', 'Wound Debridement', 'Wound Care', 'f0000001-0000-0000-0000-000000000164', true)
ON CONFLICT (id) DO NOTHING;
