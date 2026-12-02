-- Apache Pig Script: 05 - Seasonal Crop Production Aggregation
-- Project: AgriInsight India (Apache Pig & Hive)

cleaned_crops = LOAD '/user/hadoop/crop_analysis/processed/cleaned_crops'
    USING PigStorage(',')
    AS (
        State: chararray,
        District: chararray,
        Crop_Year: int,
        Season: chararray,
        Crop: chararray,
        Area: double,
        Production: double,
        Yield: double
    );

-- Group by Season and Crop
by_season_crop = GROUP cleaned_crops BY (Season, Crop);

seasonal_crop_summary = FOREACH by_season_crop GENERATE
    FLATTEN(group) AS (Season, Crop),
    COUNT(cleaned_crops) AS Record_Count,
    SUM(cleaned_crops.Area) AS Total_Area,
    SUM(cleaned_crops.Production) AS Total_Production,
    ROUND_TO(SUM(cleaned_crops.Production) / SUM(cleaned_crops.Area), 2) AS Weighted_Yield;

ordered_seasonal = ORDER seasonal_crop_summary BY Season ASC, Total_Production DESC;

STORE ordered_seasonal INTO '/user/hadoop/crop_analysis/output/seasonal_summary'
    USING PigStorage(',');
