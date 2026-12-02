-- Apache Pig Script: 06 - Historical Production Stability & Multi-Year Variance Prep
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

-- Aggregate annual production per crop for multi-year volatility computation
by_crop_year = GROUP cleaned_crops BY (Crop, Crop_Year);

annual_crop_totals = FOREACH by_crop_year GENERATE
    FLATTEN(group) AS (Crop, Crop_Year),
    SUM(cleaned_crops.Area) AS Annual_Area,
    SUM(cleaned_crops.Production) AS Annual_Production;

-- Group across years by Crop to compute min, max, mean, and year count
by_crop_series = GROUP annual_crop_totals BY Crop;

crop_stability_stats = FOREACH by_crop_series GENERATE
    group AS Crop,
    COUNT(annual_crop_totals) AS Observed_Years,
    AVG(annual_crop_totals.Annual_Production) AS Mean_Annual_Production,
    MIN(annual_crop_totals.Annual_Production) AS Min_Annual_Production,
    MAX(annual_crop_totals.Annual_Production) AS Max_Annual_Production;

STORE crop_stability_stats INTO '/user/hadoop/crop_analysis/output/production_stability'
    USING PigStorage(',');
