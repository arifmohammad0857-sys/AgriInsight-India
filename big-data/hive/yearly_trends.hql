-- Apache HiveQL Script: Yearly Historical Trends & YoY Comparison
-- Project: AgriInsight India (Apache Pig & Hive)

USE agri_analytics;

WITH yearly_totals AS (
    SELECT
        crop_year AS Year,
        COUNT(DISTINCT state) AS Active_States,
        COUNT(DISTINCT crop) AS Active_Crops,
        ROUND(SUM(area), 2) AS Total_Area_Ha,
        ROUND(SUM(production), 2) AS Total_Production_Tonnes,
        ROUND(SUM(production) / NULLIF(SUM(area), 0), 2) AS Weighted_Yield
    FROM crop_production
    GROUP BY crop_year
)
SELECT
    Year,
    Active_States,
    Active_Crops,
    Total_Area_Ha,
    Total_Production_Tonnes,
    Weighted_Yield,
    ROUND(
        (Total_Production_Tonnes - LAG(Total_Production_Tonnes) OVER (ORDER BY Year))
        / NULLIF(LAG(Total_Production_Tonnes) OVER (ORDER BY Year), 0) * 100.0,
        2
    ) AS YoY_Growth_Pct
FROM yearly_totals
ORDER BY Year ASC;
