-- Apache HiveQL Script: 01 - Database & Table Creation
-- Project: Crop Production Analysis of Indian States Using Apache Pig and Hive

CREATE DATABASE IF NOT EXISTS agri_analytics;
USE agri_analytics;

-- Raw CSV External Table mapped to HDFS input directory
CREATE EXTERNAL TABLE IF NOT EXISTS crop_production_raw (
    state STRING,
    district STRING,
    crop_year INT,
    season STRING,
    crop STRING,
    area DOUBLE,
    production DOUBLE,
    yield DOUBLE
)
ROW FORMAT DELIMITED
FIELDS TERMINATED BY ','
STORED AS TEXTFILE
LOCATION '/user/hadoop/crop_analysis/input/'
TBLPROPERTIES ('skip.header.line.count'='1');

-- Cleaned Managed Table populated from Apache Pig output
CREATE EXTERNAL TABLE IF NOT EXISTS crop_production (
    state STRING,
    district STRING,
    crop_year INT,
    season STRING,
    crop STRING,
    area DOUBLE,
    production DOUBLE,
    yield DOUBLE
)
ROW FORMAT DELIMITED
FIELDS TERMINATED BY ','
STORED AS TEXTFILE
LOCATION '/user/hadoop/crop_analysis/processed/cleaned_crops/';

-- Analytical Summary Table for State Totals
CREATE TABLE IF NOT EXISTS state_production_summary (
    state STRING,
    district_count INT,
    crop_count INT,
    total_area DOUBLE,
    total_production DOUBLE,
    avg_yield DOUBLE
)
STORED AS ORC;
