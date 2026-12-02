-- Apache Pig Script: 01 - Load Raw Agricultural CSV Data from HDFS
-- Project: Crop Production Analysis of Indian States Using Apache Pig and Hive

REGISTER /usr/lib/pig/piggybank.jar;

-- Load raw CSV skipping header row via CSVExcelStorage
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

-- Inspect schema and sample 10 rows
DESCRIBE raw_crops;
sample_records = LIMIT raw_crops 10;
DUMP sample_records;

-- Store staged raw output for verification
STORE raw_crops INTO '/user/hadoop/crop_analysis/staging/raw_staged'
    USING PigStorage(',');
