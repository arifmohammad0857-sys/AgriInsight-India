-- Apache HiveQL Script: 04 - Year-Wise Historical Production Trends
-- Project: Crop Production Analysis of Indian States Using Apache Pig and Hive

USE agri_analytics;

SELECT
    crop_year AS Year,
    COUNT(DISTINCT state) AS Active_States,
    COUNT(DISTINCT crop) AS Active_Crops,
    ROUND(SUM(area), 2) AS Total_Area_Ha,
    ROUND(SUM(production), 2) AS Total_Production_Tonnes,
    ROUND(SUM(production) / NULLIF(SUM(area), 0), 2) AS Avg_Yield
FROM crop_production
GROUP BY crop_year
ORDER BY crop_year ASC;
