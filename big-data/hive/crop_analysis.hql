-- Apache HiveQL Script: 03 - Crop-Wise Production & Yield Analysis
-- Project: Crop Production Analysis of Indian States Using Apache Pig and Hive

USE agri_analytics;

SELECT
    crop AS Crop,
    COUNT(DISTINCT state) AS States_Count,
    ROUND(SUM(area), 2) AS Total_Area_Ha,
    ROUND(SUM(production), 2) AS Total_Production_Tonnes,
    ROUND(AVG(yield), 2) AS Avg_Yield_Tonnes_Per_Ha
FROM crop_production
GROUP BY crop
ORDER BY Total_Production_Tonnes DESC;
