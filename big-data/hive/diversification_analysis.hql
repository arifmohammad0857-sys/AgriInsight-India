-- Apache HiveQL Script: Crop Diversification & Herfindahl Concentration Index (HHI)
-- Project: AgriInsight India (Apache Pig & Hive)

USE agri_analytics;

WITH state_crop AS (
    SELECT
        state,
        crop,
        SUM(production) AS crop_prod
    FROM crop_production
    GROUP BY state, crop
),
state_total AS (
    SELECT
        state,
        SUM(crop_prod) AS total_prod,
        COUNT(DISTINCT crop) AS crop_count
    FROM state_crop
    GROUP BY state
),
shares AS (
    SELECT
        sc.state,
        sc.crop,
        sc.crop_prod / NULLIF(st.total_prod, 0) AS share,
        st.crop_count
    FROM state_crop sc
    JOIN state_total st ON sc.state = st.state
)
SELECT
    state AS State,
    MAX(crop_count) AS Distinct_Crops,
    ROUND(SUM(share * share) * 10000, 1) AS HHI_Index_10000,
    ROUND(-SUM(CASE WHEN share > 0 THEN share * LN(share) ELSE 0 END), 3) AS Shannon_Index
FROM shares
GROUP BY state
ORDER BY Shannon_Index DESC;
