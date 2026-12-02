-- Apache HiveQL Script: 02 - State-Wise Production Analysis
-- Project: Crop Production Analysis of Indian States Using Apache Pig and Hive

USE agri_analytics;

SELECT
    state AS State,
    COUNT(DISTINCT district) AS Districts,
    COUNT(DISTINCT crop) AS Crops,
    ROUND(SUM(area), 2) AS Total_Area_Ha,
    ROUND(SUM(production), 2) AS Total_Production_Tonnes,
    ROUND(SUM(production) / NULLIF(SUM(area), 0), 2) AS Weighted_Yield
FROM crop_production
GROUP BY state
ORDER BY Total_Production_Tonnes DESC;
