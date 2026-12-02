-- Apache HiveQL Script: District-Wise Top Performing Crop Regions
-- Project: AgriInsight India (Apache Pig & Hive)

USE agri_analytics;

SELECT
    state AS State,
    district AS District,
    COUNT(DISTINCT crop) AS Crops_Cultivated,
    ROUND(SUM(area), 2) AS Total_Area_Ha,
    ROUND(SUM(production), 2) AS Total_Production_Tonnes,
    ROUND(SUM(production) / NULLIF(SUM(area), 0), 2) AS Avg_Yield
FROM crop_production
GROUP BY state, district
ORDER BY Total_Production_Tonnes DESC
LIMIT 20;
