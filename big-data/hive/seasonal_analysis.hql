-- Apache HiveQL Script: Seasonal Agriculture Analysis
-- Project: AgriInsight India (Apache Pig & Hive)

USE agri_analytics;

SELECT
    season AS Season,
    COUNT(DISTINCT state) AS Active_States,
    COUNT(DISTINCT crop) AS Active_Crops,
    ROUND(SUM(area), 2) AS Total_Area_Ha,
    ROUND(SUM(production), 2) AS Total_Production_Tonnes,
    ROUND(SUM(production) / NULLIF(SUM(area), 0), 2) AS Weighted_Yield
FROM crop_production
GROUP BY season
ORDER BY Total_Production_Tonnes DESC;
