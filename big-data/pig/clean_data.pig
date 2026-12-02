-- Apache Pig Script: 02 - Data Cleaning, Missing Value Filtering & Duplicate Removal
-- Project: Crop Production Analysis of Indian States Using Apache Pig and Hive

REGISTER /usr/lib/pig/piggybank.jar;

raw_crops = LOAD '/user/hadoop/crop_analysis/input/india_crop_production.csv'
    USING org.apache.pig.piggybank.storage.CSVExcelStorage(',', 'NO_MULTILINE', 'UNIX', 'SKIP_INPUT_HEADER')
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

-- Step 1: Trim whitespace and normalize categorical fields
trimmed_crops = FOREACH raw_crops GENERATE
    TRIM(State) AS State,
    TRIM(District) AS District,
    Crop_Year,
    TRIM(Season) AS Season,
    TRIM(Crop) AS Crop,
    Area,
    Production,
    Yield;

-- Step 2: Filter out records with null/missing or non-positive Area or Production
valid_crops = FILTER trimmed_crops BY
    State IS NOT NULL AND SIZE(State) > 0 AND
    District IS NOT NULL AND SIZE(District) > 0 AND
    Crop_Year IS NOT NULL AND Crop_Year >= 1990 AND
    Crop IS NOT NULL AND SIZE(Crop) > 0 AND
    Area IS NOT NULL AND Area > 0.0 AND
    Production IS NOT NULL AND Production >= 0.0;

-- Step 3: Remove duplicate records across all fields
deduplicated_crops = DISTINCT valid_crops;

-- Step 4: Recompute Yield (Tonnes/Hectare) when missing or zero
cleaned_crops = FOREACH deduplicated_crops GENERATE
    State,
    District,
    Crop_Year,
    (Season IS NULL OR SIZE(Season) == 0 ? 'Whole Year' : Season) AS Season,
    Crop,
    Area,
    Production,
    (Yield IS NULL OR Yield <= 0.0 ? ROUND_TO((Production / Area), 4) : Yield) AS Yield;

-- Step 5: Store cleaned dataset in HDFS for Hive external/managed table ingestion
STORE cleaned_crops INTO '/user/hadoop/crop_analysis/processed/cleaned_crops'
    USING PigStorage(',');
