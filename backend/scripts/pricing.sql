
INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((200 + random() * (600 - 200)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((200 + random() * (600 - 200)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((200 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((600 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '93000'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((500 + random() * (1500 - 500)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((500 + random() * (1500 - 500)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((500 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((1500 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '93306'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((300 + random() * (1000 - 300)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((300 + random() * (1000 - 300)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((300 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((1000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '93015'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((25000 + random() * (80000 - 25000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((25000 + random() * (80000 - 25000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((25000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((80000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '92928'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((80000 + random() * (200000 - 80000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((80000 + random() * (200000 - 80000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((80000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((200000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '231'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((30000 + random() * (100000 - 30000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((30000 + random() * (100000 - 30000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((30000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((100000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '33206'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((5000 + random() * (15000 - 5000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((5000 + random() * (15000 - 5000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((5000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((15000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '43274'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((20000 + random() * (50000 - 20000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((20000 + random() * (50000 - 20000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((20000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((50000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '43644'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((3000 + random() * (8000 - 3000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((3000 + random() * (8000 - 3000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((3000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((8000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '46221'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((2000 + random() * (6000 - 2000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((2000 + random() * (6000 - 2000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((2000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((6000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '47000'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((1000 + random() * (5000 - 1000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((1000 + random() * (5000 - 1000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((1000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((5000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '99285'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((200 + random() * (500 - 200)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((200 + random() * (500 - 200)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((200 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((500 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '99203'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((10000 + random() * (25000 - 10000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((10000 + random() * (25000 - 10000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((10000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((25000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '60500'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((1500 + random() * (4000 - 1500)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((1500 + random() * (4000 - 1500)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((1500 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((4000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '69436'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((4000 + random() * (10000 - 4000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((4000 + random() * (10000 - 4000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((4000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((10000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '42820'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((5000 + random() * (15000 - 5000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((5000 + random() * (15000 - 5000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((5000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((15000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '31255'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((50000 + random() * (100000 - 50000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((50000 + random() * (100000 - 50000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((50000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((100000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '69930'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((5000 + random() * (15000 - 5000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((5000 + random() * (15000 - 5000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((5000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((15000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '66180'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((5000 + random() * (15000 - 5000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((5000 + random() * (15000 - 5000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((5000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((15000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '67108'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((300 + random() * (1000 - 300)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((300 + random() * (1000 - 300)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((300 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((1000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '95004'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((50 + random() * (300 - 50)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((50 + random() * (300 - 50)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((50 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((300 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '80053'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((100 + random() * (400 - 100)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((100 + random() * (400 - 100)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((100 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((400 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '80305'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((500 + random() * (3000 - 500)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((500 + random() * (3000 - 500)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((500 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((3000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '81479'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((200 + random() * (1000 - 200)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((200 + random() * (1000 - 200)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((200 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((1000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '88305'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((200 + random() * (600 - 200)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((200 + random() * (600 - 200)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((200 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((600 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '90791'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((150 + random() * (400 - 150)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((150 + random() * (400 - 150)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((150 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((400 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '90837'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((15000 + random() * (40000 - 15000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((15000 + random() * (40000 - 15000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((15000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((40000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '29888'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((5000 + random() * (15000 - 5000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((5000 + random() * (15000 - 5000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((5000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((15000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '28296'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((3000 + random() * (8000 - 3000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((3000 + random() * (8000 - 3000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((3000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((8000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '64721'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((5000 + random() * (20000 - 5000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((5000 + random() * (20000 - 5000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((5000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((20000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '27244'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((8000 + random() * (20000 - 8000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((8000 + random() * (20000 - 8000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((8000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((20000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '29881'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((8000 + random() * (20000 - 8000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((8000 + random() * (20000 - 8000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((8000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((20000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '29826'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((1000 + random() * (4000 - 1000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((1000 + random() * (4000 - 1000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((1000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((4000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '10004'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((3000 + random() * (15000 - 3000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((3000 + random() * (15000 - 3000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((3000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((15000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '96413'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((15000 + random() * (40000 - 15000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((15000 + random() * (40000 - 15000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((15000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((40000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '19303'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((5000 + random() * (20000 - 5000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((5000 + random() * (20000 - 5000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((5000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((20000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '77385'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((500 + random() * (2000 - 500)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((500 + random() * (2000 - 500)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((500 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((2000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '96365'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((200 + random() * (800 - 200)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((200 + random() * (800 - 200)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((200 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((800 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '97597'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((100 + random() * (400 - 100)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((100 + random() * (400 - 100)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((100 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((400 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '71046'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((200 + random() * (600 - 200)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((200 + random() * (600 - 200)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((200 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((600 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '76856'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((200 + random() * (500 - 200)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((200 + random() * (500 - 200)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((200 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((500 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '77067'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((3000 + random() * (8000 - 3000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((3000 + random() * (8000 - 3000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((3000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((8000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '78815'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((200 + random() * (500 - 200)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((200 + random() * (500 - 200)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((200 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((500 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '77080'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((100 + random() * (300 - 100)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((100 + random() * (300 - 100)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((100 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((300 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '97530'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((100 + random() * (300 - 100)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((100 + random() * (300 - 100)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((100 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((300 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '97110'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((100 + random() * (300 - 100)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((100 + random() * (300 - 100)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((100 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((300 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '92507'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((500 + random() * (1500 - 500)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((500 + random() * (1500 - 500)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((500 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((1500 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '90935'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((15000 + random() * (40000 - 15000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((15000 + random() * (40000 - 15000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((15000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((40000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '58150'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((1000 + random() * (4000 - 1000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((1000 + random() * (4000 - 1000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((1000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((4000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '95810'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((20000 + random() * (50000 - 20000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((20000 + random() * (50000 - 20000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((20000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((50000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '63030'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((25000 + random() * (60000 - 25000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((25000 + random() * (60000 - 25000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((25000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((60000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '63047'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((1500 + random() * (4000 - 1500)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((1500 + random() * (4000 - 1500)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((1500 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((4000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '62322'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((3000 + random() * (8000 - 3000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((3000 + random() * (8000 - 3000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((3000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((8000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '52353'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((8000 + random() * (25000 - 8000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((8000 + random() * (25000 - 8000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((8000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((25000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '50590'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((20000 + random() * (50000 - 20000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((20000 + random() * (50000 - 20000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((20000 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((50000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '55866'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((500 + random() * (2000 - 500)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND(((500 + random() * (2000 - 500)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND(((500 * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND(((2000 * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '55250'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((200 + random() * (600 - 200)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '93000'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((500 + random() * (1500 - 500)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '93306'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((300 + random() * (1000 - 300)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '93015'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((25000 + random() * (80000 - 25000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '92928'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((80000 + random() * (200000 - 80000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '231'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((30000 + random() * (100000 - 30000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '33206'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((5000 + random() * (15000 - 5000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '43274'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((20000 + random() * (50000 - 20000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '43644'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((3000 + random() * (8000 - 3000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '46221'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((2000 + random() * (6000 - 2000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '47000'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((1000 + random() * (5000 - 1000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '99285'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((200 + random() * (500 - 200)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '99203'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((10000 + random() * (25000 - 10000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '60500'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((1500 + random() * (4000 - 1500)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '69436'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((4000 + random() * (10000 - 4000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '42820'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((5000 + random() * (15000 - 5000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '31255'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((50000 + random() * (100000 - 50000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '69930'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((5000 + random() * (15000 - 5000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '66180'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((5000 + random() * (15000 - 5000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '67108'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((300 + random() * (1000 - 300)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '95004'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((50 + random() * (300 - 50)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '80053'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((100 + random() * (400 - 100)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '80305'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((500 + random() * (3000 - 500)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '81479'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((200 + random() * (1000 - 200)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '88305'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((200 + random() * (600 - 200)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '90791'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((150 + random() * (400 - 150)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '90837'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((15000 + random() * (40000 - 15000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '29888'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((5000 + random() * (15000 - 5000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '28296'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((3000 + random() * (8000 - 3000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '64721'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((5000 + random() * (20000 - 5000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '27244'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((8000 + random() * (20000 - 8000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '29881'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((8000 + random() * (20000 - 8000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '29826'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((1000 + random() * (4000 - 1000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '10004'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((3000 + random() * (15000 - 3000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '96413'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((15000 + random() * (40000 - 15000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '19303'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((5000 + random() * (20000 - 5000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '77385'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((500 + random() * (2000 - 500)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '96365'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((200 + random() * (800 - 200)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '97597'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((100 + random() * (400 - 100)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '71046'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((200 + random() * (600 - 200)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '76856'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((200 + random() * (500 - 200)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '77067'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((3000 + random() * (8000 - 3000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '78815'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((200 + random() * (500 - 200)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '77080'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((100 + random() * (300 - 100)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '97530'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((100 + random() * (300 - 100)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '97110'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((100 + random() * (300 - 100)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '92507'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((500 + random() * (1500 - 500)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '90935'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((15000 + random() * (40000 - 15000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '58150'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((1000 + random() * (4000 - 1000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '95810'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((20000 + random() * (50000 - 20000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '63030'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((25000 + random() * (60000 - 25000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '63047'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((1500 + random() * (4000 - 1500)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '62322'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((3000 + random() * (8000 - 3000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '52353'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((8000 + random() * (25000 - 8000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '50590'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((20000 + random() * (50000 - 20000)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '55866'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );


INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '349a9a88-1cd7-488c-9321-6b7739ee5b6e'::uuid as ingestion_run_id,
    ROUND(((500 + random() * (2000 - 500)) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '55250'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );

