-- Apache Pig Script: 03 - State-Wise Crop Production Aggregation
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

-- Group records by State
by_state = GROUP cleaned_crops BY State;

-- Aggregate Total Production, Total Area, Record Count, and Average Yield per State
state_summary = FOREACH by_state {
    districts = DISTINCT cleaned_crops.District;
    crops = DISTINCT cleaned_crops.Crop;
    GENERATE
        group AS State,
        COUNT(districts) AS District_Count,
        COUNT(crops) AS Crop_Count,
        SUM(cleaned_crops.Area) AS Total_Area,
        SUM(cleaned_crops.Production) AS Total_Production,
        ROUND_TO(SUM(cleaned_crops.Production) / SUM(cleaned_crops.Area), 2) AS Weighted_Yield;
};

-- Order states by Total Production descending
ordered_states = ORDER state_summary BY Total_Production DESC;

-- Store aggregated state results in HDFS
STORE ordered_states INTO '/user/hadoop/crop_analysis/output/state_summary'
    USING PigStorage(',');
