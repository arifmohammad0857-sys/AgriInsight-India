-- Apache Pig Script: 04 - Crop-Wise Production & Yield Aggregation
-- Project: Crop Production Analysis of Indian States Using Apache Pig and Hive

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

-- Group records by Crop
by_crop = GROUP cleaned_crops BY Crop;

-- Compute Crop-level metrics across all Indian states
crop_summary = FOREACH by_crop {
    states = DISTINCT cleaned_crops.State;
    GENERATE
        group AS Crop,
        COUNT(states) AS Producing_States,
        SUM(cleaned_crops.Area) AS Total_Area,
        SUM(cleaned_crops.Production) AS Total_Production,
        ROUND_TO(SUM(cleaned_crops.Production) / SUM(cleaned_crops.Area), 2) AS Average_Yield,
        MAX(cleaned_crops.Yield) AS Peak_Yield;
};

-- Sort crops by Total Production descending
ordered_crops = ORDER crop_summary BY Total_Production DESC;

-- Store aggregated crop results in HDFS
STORE ordered_crops INTO '/user/hadoop/crop_analysis/output/crop_summary'
    USING PigStorage(',');
