-- Apache HiveQL Script: Crop Production Historical Stability (Mean & Range)
-- Project: AgriInsight India (Apache Pig & Hive)

USE agri_analytics;

WITH annual_crop AS (
    SELECT
        crop,
        crop_year,
        SUM(production) AS annual_prod
    FROM crop_production
    GROUP BY crop, crop_year
)
SELECT
    crop AS Crop,
    COUNT(crop_year) AS Years_Observed,
    ROUND(AVG(annual_prod), 2) AS Mean_Annual_Production,
    ROUND(MIN(annual_prod), 2) AS Min_Annual_Production,
    ROUND(MAX(annual_prod), 2) AS Max_Annual_Production
FROM annual_crop
GROUP BY crop
ORDER BY Mean_Annual_Production DESC;
