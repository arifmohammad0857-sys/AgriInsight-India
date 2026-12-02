-- Apache HiveQL Script: 05 - Top 10 Crop Producing States Ranking
-- Project: Crop Production Analysis of Indian States Using Apache Pig and Hive

USE agri_analytics;

SELECT
    state AS State,
    ROUND(SUM(production), 2) AS Total_Production_Tonnes,
    ROUND(SUM(area), 2) AS Total_Area_Ha,
    ROUND(SUM(production) / NULLIF(SUM(area), 0), 2) AS Avg_Yield
FROM crop_production
GROUP BY state
ORDER BY Total_Production_Tonnes DESC
LIMIT 10;
